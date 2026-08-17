export default () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '4000', 10),
  appBaseUrl: process.env.APP_BASE_URL ?? 'http://localhost:4000',
  customerWebUrl: process.env.CUSTOMER_WEB_URL ?? 'http://localhost:3000',
  adminWebUrl: process.env.ADMIN_WEB_URL ?? 'http://localhost:3001',

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-only-insecure-secret',
    customerTtl: process.env.JWT_CUSTOMER_TTL ?? '7d',
    adminTtl: process.env.JWT_ADMIN_TTL ?? '12h',
  },

  otp: {
    ttlMinutes: parseInt(process.env.OTP_TTL_MINUTES ?? '10', 10),
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS ?? '5', 10),
  },

  booking: {
    paymentDeadlineMinutes: parseInt(process.env.BOOKING_PAYMENT_DEADLINE_MINUTES ?? '30', 10),
  },

  flutterwave: {
    publicKey: process.env.FLUTTERWAVE_PUBLIC_KEY ?? '',
    secretKey: process.env.FLUTTERWAVE_SECRET_KEY ?? '',
    secretHash: process.env.FLUTTERWAVE_SECRET_HASH ?? '',
    baseUrl: process.env.FLUTTERWAVE_BASE_URL ?? 'https://api.flutterwave.com/v3',
  },

  s3: {
    endpoint: process.env.S3_ENDPOINT ?? '',
    region: process.env.S3_REGION ?? 'us-east-1',
    bucket: process.env.S3_BUCKET ?? '',
    accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
    publicBaseUrl: process.env.S3_PUBLIC_BASE_URL ?? '',
  },

  postmark: {
    serverToken: process.env.POSTMARK_SERVER_TOKEN ?? '',
    fromEmail: process.env.POSTMARK_FROM_EMAIL ?? 'bookings@luxtripmotors.example',
  },

  africastalking: {
    username: process.env.AFRICASTALKING_USERNAME ?? 'sandbox',
    apiKey: process.env.AFRICASTALKING_API_KEY ?? '',
    senderId: process.env.AFRICASTALKING_SENDER_ID ?? 'LUXTRIP',
  },

});
