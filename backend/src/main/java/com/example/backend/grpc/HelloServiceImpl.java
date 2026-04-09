package com.example.backend.grpc;

import com.example.backend.grpc.HelloProto.*;
import io.grpc.Status;
import io.grpc.stub.StreamObserver;
import net.devh.boot.grpc.server.service.GrpcService;

@GrpcService
public class HelloServiceImpl extends HelloServiceGrpc.HelloServiceImplBase {

    @Override
    public void sayHello(
            HelloRequest request,
            StreamObserver<HelloResponse> responseObserver) {

        int age = request.getAge();

        if (age <= 0) {
            responseObserver.onError(
                Status.INVALID_ARGUMENT
                    .withDescription("age must be a positive number")
                    .asRuntimeException()
            );
            return;
        }

        if (request.getAgeGroup() == AgeGroup.AGE_GROUP_UNSPECIFIED) {
            responseObserver.onError(
                Status.INVALID_ARGUMENT
                    .withDescription("age_group must be specified")
                    .asRuntimeException()
            );
            return;
        }

        User user = User.newBuilder()
            .setName(request.getName())
            .setAge(age)
            .setAgeGroup(request.getAgeGroup())
            .build();

        HelloResponse response = HelloResponse.newBuilder()
            .addUsers(user)
            .build();

        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }
}
