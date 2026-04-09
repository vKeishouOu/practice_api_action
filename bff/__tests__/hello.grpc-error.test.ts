// @ts-nocheck
import request from 'supertest';
import { createApp } from '../app';
import * as grpc from '@grpc/grpc-js';

describe('/hello gRPC error translation', () => {
    it('gRPC INVALID_ARGUMENT is translated to HTTP 400', async () => {
    const fakeGrpcClient = {
        SayHello: (_req, callback) => {
        callback({
            code: grpc.status.INVALID_ARGUMENT,
            details: 'invalid argument',
        });
        },
    };

    const app = createApp({ grpcClient: fakeGrpcClient });

    const res = await request(app)
        .get('/hello')
        .query({
        name: 'Alice',
        age: '20',
        age_group: 'CHILD',
        });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
        error: 'invalid argument',
    });
    });

    it('gRPC UNAVAILABLE is translated to HTTP 503', async () => {
    const fakeGrpcClient = {
        SayHello: (_req, callback) => {
        callback({
            code: grpc.status.UNAVAILABLE,
            details: 'backend unavailable',
        });
        },
    };

    const app = createApp({ grpcClient: fakeGrpcClient });

    const res = await request(app)
        .get('/hello')
        .query({
        name: 'Alice',
        age: '20',
        age_group: 'CHILD',
        });

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
        error: 'service unavailable',
    });
    });
});
