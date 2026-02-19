const { S3Client } = require('@aws-sdk/client-s3');

// Специальная конфигурация для Yandex Object Storage
const s3Config = {
    endpoint: process.env.S3_ENDPOINT || 'https://storage.yandexcloud.net',
    credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY,
        secretAccessKey: process.env.S3_SECRET_KEY,
    },
    region: process.env.S3_REGION || 'ru-central1',
    
    // КРИТИЧЕСКИ ВАЖНО для Yandex Object Storage:
    forcePathStyle: true,           // обязательно!
    signatureVersion: 'v4',         // используем v4 подпись
    
    // Дополнительные параметры для стабильности
    maxAttempts: 3,                // повторяем при ошибках
    requestHandler: undefined,     // используем дефолтный
    
    // Явно указываем протокол и хост
    tls: true,                    // HTTPS
    bucketEndpoint: false,
    useArnRegion: false
};

// Создаем клиент
const s3 = new S3Client(s3Config);

const BUCKET = process.env.S3_BUCKET;
const PUBLIC_URL = `https://${BUCKET}.storage.yandexcloud.net`;

console.log('📦 S3 Client configured for Yandex Cloud:');
console.log(`  - Endpoint: ${s3Config.endpoint}`);
console.log(`  - Bucket: ${BUCKET}`);
console.log(`  - Region: ${s3Config.region}`);
console.log(`  - Public URL: ${PUBLIC_URL}`);

module.exports = { s3, BUCKET, PUBLIC_URL };