import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { createApp } from './app.js';

// ===== path設定 =====
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PROTO_PATH = path.join(__dirname, '../proto/hello.proto');

// ===== proto load =====
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: Number,
    defaults: true,
    oneofs: true,
});

const proto = grpc.loadPackageDefinition(packageDefinition) as any;

const HelloServiceClient =
    proto.hello.HelloService as grpc.ServiceClientConstructor;

const rawGrpcClient = new HelloServiceClient(
    'localhost:50051',
    grpc.credentials.createInsecure()
);

const grpcClient = {
    SayHello: (req: any, cb: (err: any, response: any) => void) => {
    rawGrpcClient.SayHello(req, cb);
    },
};

// ===== ここで app を作る =====
const app = createApp({ grpcClient });

// ===== listen はここだけ =====
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`✅ BFF server running on port ${PORT}`);
});
