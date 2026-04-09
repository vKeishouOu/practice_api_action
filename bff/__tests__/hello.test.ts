// @ts-nocheck
import request from 'supertest';
import { createApp } from '../app';

describe('/hello (success case)', () => {
    it('returns users when input is valid', async () => {
    // ✅ gRPC を fake で用意
    const fakeGrpcClient = {
        SayHello: (req, callback) => {
        // gRPC が返してくる体を再現
        callback(null, {
            users: [
            {
                name: req.name,
                age: req.age,
                age_group: req.age_group,
            },
            ],
        });
        },
    };

    // ✅ listen しない Express app を生成
    const app = createApp({ grpcClient: fakeGrpcClient });

    // ✅ HTTP リクエストを送る
    const res = await request(app)
        .get('/hello')
        .query({
        name: 'Jacqueline',
        age: '20',
        age_group: 'CHILD',
        });

    // ✅ ステータス確認
    expect(res.status).toBe(200);

    // ✅ レスポンス内容確認
    expect(res.body).toEqual({
        users: [
        {
            name: 'Jacqueline',
            age: 20,
            age_group: 1,
        },
        ],
    });
    });
});
