const express = require('express');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const app = express();
const PORT = 3000;


const PROTO_PATH = '../proto/hello.proto';

const packageDefinition = protoLoader.loadSync(PROTO_PATH);
const helloProto = grpc.loadPackageDefinition(packageDefinition);

const grpcClient = new helloProto.HelloService(
    'localhost:50051',
    grpc.credentials.createInsecure()
);

app.get('/hello', (req, res) => {
    const {name, age, age_group} = req.query;

    if(!name || !age || !age_group){
        res.status(400).json({
            error: 'name, age, age_group are required'
        });
        return;
    }

    const ageNumber = Number(age);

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

    const ageGroupMap = {
        CHILD: 1,
        ADULT: 2,
        SENIOR: 3,
    };

    const ageGroupValue = ageGroupMap[String(age_group)];

    if (!ageGroupValue) {
        res.status(400).json({
            error: 'age_group must be one of CHILD, ADULT, SENIOR'
        });
        return;
    }

    const grpcRequest = {
        name: String(name),
        age: ageNumber,
        ageGroup: ageGroupValue,
    };

    const ageGroupReverseMap = {
        1: 'CHILD',
        2: 'ADULT',
        3: 'SENIOR',
    }

    grpcClient.SayHello(grpcRequest,(err, response) => {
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

        const users = response.users.map((user) => {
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
