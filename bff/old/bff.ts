import { Request, Response } from 'express';
import type { ServiceError } from '@grpc/grpc-js';
import express from 'express';

import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import path from 'node:path';

import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';

const app = express();
const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PROTO_PATH = path.join(__dirname, '../proto/hello.proto');

let packageDefinition;
try {
    packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: Number,
    defaults: true,
    oneofs: true,
    });
} catch (e) {
    console.error('❌ Failed to load proto:', e);
    process.exit(1);
}

const helloProto = grpc.loadPackageDefinition(packageDefinition) as any;

const HelloServiceClient =
    helloProto.hello.HelloService as grpc.ServiceClientConstructor;

const grpcClient = new HelloServiceClient(
    'localhost:50051',
    grpc.credentials.createInsecure()
);

const HEALTH_PROTO_PATH = path.join(
    __dirname,
    '../proto/grpc/health/v1/health.proto'
);

const healthPackageDef = protoLoader.loadSync(HEALTH_PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: Number,
    defaults: true,
    oneofs: true,
});

const healthProto = grpc.loadPackageDefinition(healthPackageDef) as any;

const HealthClient =
    healthProto.grpc.health.v1.Health as grpc.ServiceClientConstructor;

const healthClient = new HealthClient(
    'localhost:50051',
    grpc.credentials.createInsecure()
);

app.get('/healthz', (_req: Request, res: Response) => {
    res.status(200).json({
    status: 'ok',
    });
});

app.get('/readyz', (_req: Request, res: Response) => {
    healthClient.check({ service: '' }, (err: ServiceError | null, response: any) => {
        if (err) {
            return res.status(503).json({
                status: 'not ready',
                reason: 'grpc backend unavailable',
            });
        }

    res.status(200).json({
    status: 'ready',
    });
    });
});

app.get('/hello', (req: Request, res: Response) => {
    const name = req.query.name as string | undefined;
    const age = req.query.age as string | undefined;
    const age_group = req.query.age_group as string | undefined;

    if(!name || !age || !age_group){
        res.status(400).json({
            error: 'name, age, age_group are required'
        });
        return;
    }

    const ageNumber: number = Number(age);

    if (Number.isNaN(ageNumber)) {
        res.status(400).json({
            error: 'age must be a number'
        });
        return;
    }
    if (ageNumber <= 0) {
        res.status(400).json({
            error: 'age must be a positive number by rest'
        });
        return;
    }

    const ageGroupMap: Record<'CHILD' | 'ADULT' | 'SENIOR', number> = {
        CHILD: 1,
        ADULT: 2,
        SENIOR: 3,
    };

    const ageGroupKey = String(age_group);

    if (!(ageGroupKey in ageGroupMap)) {
        res.status(400).json({
            error: 'age_group must be one of CHILD, ADULT, SENIOR'
        });
        return;
    }

    const ageGroupValue = ageGroupMap[ageGroupKey as keyof typeof ageGroupMap];

    const grpcRequest = {
        name: String(name),
        age: ageNumber,
        age_group: ageGroupValue,
    };

    const ageGroupReverseMap: Record<number, 'CHILD' | 'ADULT' | 'SENIOR'> = {
        1: 'CHILD',
        2: 'ADULT',
        3: 'SENIOR',
    }

    grpcClient.SayHello(grpcRequest,(err: ServiceError | null, response : any) => {
        if(err){
            switch(err.code) {
                case grpc.status.INVALID_ARGUMENT:
                    res.status(400).json({
                        error: err.details
                    });
                    return;

                case grpc.status.NOT_FOUND:
                    res.status(404).json({
                        code : 'NOT_FOUND',
                        message: err.details
                        });
                    return;

                default:
                    res.status(500).json({
                        code : 'INTERNAL',
                        message: 'internal server error'
                        });
                    return;
            }
        }

        type UserResponse = {
        name: string;
        age: number;
        age_group: 'CHILD' | 'ADULT' | 'SENIOR' | 'UNKNOWN';
        };

        const users :UserResponse[] = response.users.map((user : any) => {
            return{
                name: user.name,
                age: user.age,
                age_group: ageGroupReverseMap[user.age_group] ?? 'UNKNOWN',
            };
        });

        res.json({ users });
    });
});

app.listen(PORT, () =>{
    console.log(`BFF sever running on port ${PORT}`);
});
