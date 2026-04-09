const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const PROTO_PATH = './proto/hello.proto';

const packageDefinition = protoLoader.loadSync(PROTO_PATH);
const helloProto = grpc.loadPackageDefinition(packageDefinition);

function sayHello(call, callback){
    const name = call.request.name;
    const age = call.request.age;
    const ageGroup = call.request.ageGroup;
    const messages = [`Hello, ${name}! You are ${age} years old`,
        `${name} is ${age}`,
        `Nice to meet you`
    ];
    const users = [
        {
            name: 'Alice',
            age: 10,
            ageGroup: 1,
        },
        {
            name: 'Bob',
            age: 25,
            ageGroup: 2,
        },
        {
            name: 'Jack',
            age: 99,
            ageGroup: 3,
        }
    ]

    let ageGroupLabel;

    switch (ageGroup){
        case 1 :
            ageGroupLabel = 'CHILD';
            break;
        case 2 :
            ageGroupLabel = 'ADULT';
            break;
        case 3 :
            ageGroupLabel = 'SENIOR';
            break;
        default :
            ageGroupLabel = 'UNKNOWN';
    }

    if (!age || age <= 0) {
        callback({
        code: grpc.status.INVALID_ARGUMENT,
        details: 'age must be a positive number'
        });
        return;
    }

    callback(null, {
        messages: [messages,
        `Group ${ageGroupLabel}`],
        age : age,
        users: users
    });

};

const server = new grpc.Server();
server.addService(helloProto.HelloService.service, {
    SayHello: sayHello
});

server.bindAsync(
    '0.0.0.0:50051',
    grpc.ServerCredentials.createInsecure(),
    () => {
        console.log('gRPC server running on port 50051');
    }
);
