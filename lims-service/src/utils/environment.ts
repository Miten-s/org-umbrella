import dotenv from "dotenv";

dotenv.config();

const envConfig = process.env;

const ENV = {
  PORT: envConfig.PORT,
  LIMS_POSTGRES_URI: envConfig.LIMS_POSTGRES_URI,
  JWT_SECRET: envConfig.JWT_SECRET,
  INTERNAL_API_KEY: envConfig.INTERNAL_API_KEY,
  BACKEND_INTERNAL_URL: envConfig.BACKEND_INTERNAL_URL,
  CORS_ORIGINS: envConfig.CORS_ORIGINS,
  NODE_ENV: envConfig.NODE_ENV,
  KAFKA_BROKER: envConfig.KAFKA_BROKER,
  KAFKA_CLIENT_ID: envConfig.KAFKA_CLIENT_ID,
  KAFKA_GROUP_ID: envConfig.KAFKA_GROUP_ID,
  REDIS_ENABLED: envConfig.REDIS_ENABLED !== "false",
  REDIS_SERVER_URL: envConfig.REDIS_SERVER_URL,
  REDIS_SERVER_PASSWORD: envConfig.REDIS_SERVER_PASSWORD
};

export default ENV;
