const inventory = require('./legacy-renderer.json');

module.exports = {
  revision: '8c8edfc0ad1d40c66fb253df06bd2f5d91fc5dc5',
  inventory,
  files: Object.values(inventory).flat(),
};
