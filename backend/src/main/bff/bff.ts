import { Request, Response } from 'express';
import type { ServiceError } from '@grpc/grpc-js';
import express from 'express';

import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';


const app = express();
const PORT = 3000;

const PROTO_PATH = '../proto/hello.proto';

const packageDefinition = protoLoader.loadSync(PROTO_PATH);
const helloProto = grpc.loadPackageDefinition(packageDefinition);


const HelloServiceClient =
    helloProto.HelloService as grpc.ServiceClientConstructor;

const grpcClient = new HelloServiceClient(
    'localhost:50051',
    grpc.credentials.createInsecure()
);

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
        ageGroup: ageGroupValue,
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
                age_group: ageGroupReverseMap[user.ageGroup] ?? 'UNKNOWN',
            };
        });

        res.json({ users });
    });
});

app.listen(PORT, () =>{
    console.log(`BFF sever running on port ${PORT}`);
});
