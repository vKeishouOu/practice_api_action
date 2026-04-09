// @ts-nocheck
import request from 'supertest';
import { createApp } from '../app';

describe('/healthz', () => {
    it('returns ok', async () => {
    const fakeGrpcClient = {
        SayHello: (_req, callback) => {
        callback(null, {});
        },
    };

    const app = createApp({ grpcClient: fakeGrpcClient });

    const res = await request(app).get('/healthz');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    });
});
