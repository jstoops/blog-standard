const LOCAL = ['localhost', '127.0.0.1', '[::1]'];

// The tests delete data, so they only run on a MongoDB on this computer.
export const requireLocalUri = (uri) => {
  if (!uri) {
    throw new Error(
      'Set TEST_MONGODB_URI to a local MongoDB, for example mongodb://127.0.0.1:27017'
    );
  }
  // The hosts are between the scheme (and any user and password) and the first / or ?
  const hosts = uri.match(/^mongodb:\/\/(?:[^@/?]*@)?([^@/?]+)(?:[/?]|$)/)?.[1];
  const isLocal = hosts
    ?.split(',')
    .every((host) => LOCAL.includes(host.replace(/:\d+$/, '').toLowerCase()));
  if (!isLocal) {
    throw new Error('TEST_MONGODB_URI must be a MongoDB on this computer');
  }
  return uri;
};
