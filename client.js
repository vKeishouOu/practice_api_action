const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const PROTO_PATH = './proto/hello.proto';

const packageDefinition = protoLoader.loadSync(PROTO_PATH);
const helloProto = grpc.loadPackageDefinition(packageDefinition);

const client = new helloProto.HelloService(
    'localhost:50051',
    grpc.credentials.createInsecure()
);

client.SayHello({name: 'API Beginner', age: 125, ageGroup: 3},(err,response) => {
    if(err){
        console.error(err);
        return;
    }
    response.users.forEach((user) => {
        console.log(
            `name = ${user.name}, age = ${user.age}, ageGroup = ${user.ageGroup}`
        );
    });
});
