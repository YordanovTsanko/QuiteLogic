process.env.NODE_ENV = 'test';
process.env.APP_URL ??= 'http://localhost:5173';
process.env.LOG_LEVEL = 'silent';
await import('../src/config/zod.js');
