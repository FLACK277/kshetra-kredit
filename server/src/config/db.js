const mongoose = require('mongoose');
const env = require('./env');

function buildDatabaseUri(baseUri, targetDbName) {
  if (!baseUri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB');
  }
  const [withoutQuery, query] = baseUri.split('?');
  const protocolEnd = withoutQuery.indexOf('://');
  if (protocolEnd === -1) {
    throw new Error('Invalid MongoDB URI format');
  }
  const hostStart = protocolEnd + 3;
  const pathSlash = withoutQuery.indexOf('/', hostStart);
  const baseWithoutDb = pathSlash === -1 ? withoutQuery : withoutQuery.slice(0, pathSlash);
  return `${baseWithoutDb}/${targetDbName}${query ? `?${query}` : ''}`;
}

function getTestMongoUri() {
  if (process.env.MONGODB_URI_TEST) {
    return buildDatabaseUri(process.env.MONGODB_URI_TEST, 'app_test');
  }
  return buildDatabaseUri(env.MONGODB_URI, 'app_test');
}

async function connectDB(uriOverride) {
  const uri = uriOverride || env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured');
  }
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000
  });
  return mongoose.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
  buildDatabaseUri,
  getTestMongoUri
};
