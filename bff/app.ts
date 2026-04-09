// @ts-nocheck
import express from 'express';
import * as grpc from '@grpc/grpc-js';

export function createApp({ grpcClient }) {
    const app = express();

    app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok' });
    });

    app.get('/hello', (req, res) => {
    const { name, age, age_group } = req.query;

    if (!name || !age || !age_group) {
        return res.status(400).json({
        error: 'name, age, age_group are required',
        });
    }

    const ageNumber = Number(age);
    if (Number.isNaN(ageNumber) || ageNumber <= 0) {
        return res.status(400).json({
        error: 'age must be a positive number',
        });
    }

    const ageGroupMap = {
        CHILD: 1,
        ADULT: 2,
        SENIOR: 3,
    };

    const ageGroupValue = ageGroupMap[String(age_group)];
    if (ageGroupValue === undefined) {
        return res.status(400).json({
        error: 'invalid age_group',
        });
    }

    grpcClient.SayHello(
        {
        name,
        age: ageNumber,
        age_group: ageGroupValue,
        },
        (err, response) => {
        if (err) {
            if (err.code === grpc.status.INVALID_ARGUMENT) {
            return res.status(400).json({ error: err.details });
            };
            if (err.code === grpc.status.UNAVAILABLE) {
            return res.status(503).json({ error: 'service unavailable' });
            }
            return res.status(500).json({ error: 'internal server error' });
        }

        res.json({ users: response.users });
        }
    );
});

    return app;
}
