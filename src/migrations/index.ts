import * as migration_20261208_171624_initial from './20261208_171624_initial';

export const migrations = [
  {
    up: migration_20261208_171624_initial.up,
    down: migration_20261208_171624_initial.down,
    name: '20261208_171624_initial'
  },
];
