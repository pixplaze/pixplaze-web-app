export const role = {
  USER: {name: 'USER', code: 'RUSR'},
  ADMIN: {name: 'ADMIN', code: 'RADM'},
  SYSTEM: {name: 'SYSTEM', code: 'RSYS'},
  MINECRAFT_PLAYER: {name: 'MINECRAFT_PLAYER', code: 'RMPL'},
  MINECRAFT_OPERATOR: {name: 'MINECRAFT_OPERATOR', code: 'RMOP'},
  MINECRAFT_OWNER: {name: 'MINECRAFT_OWNER', code: 'RMOW'},
  MINECRAFT_SERVER: {name: 'MINECRAFT_SERVER', code: 'RMSV'},
  of: (code) => {
    switch (code) {
      case 'RUSR':
      case 'USER':
        return role.USER;
      case 'RADM':
      case 'ADMIN':
        return role.ADMIN;
      case 'RSYS':
      case 'SYSTEM':
        return role.SYSTEM;
      case 'RMPL':
      case 'MINECRAFT_PLAYER':
        return role.MINECRAFT_PLAYER;
      case 'RMOP':
      case 'MINECRAFT_OPERATOR':
        return role.MINECRAFT_OPERATOR;
      case 'RMOW':
      case 'MINECRAFT_OWNER':
        return role.MINECRAFT_OWNER;
      case 'RMSV':
      case 'MINECRAFT_SERVER':
        return role.MINECRAFT_SERVER;
      default: return null;
    }
  }
}

export const source = {
  APPLICATION_AUTHORIZED_DEVICE: 'AAD',
  MINECRAFT_AUTHORIZED_DEVICE: 'MAD',
  NOT_AUTHORIZED_DEVICE: 'NAD',
  SYSTEM_AUTHORIZED_DEVICE: 'SAD',
  of: (code) => {
    switch (code) {
      case 'AAD':
      case 'APPLICATION_AUTHORIZED_DEVICE':
        return source.APPLICATION_AUTHORIZED_DEVICE;
      case 'MAD':
      case 'MINECRAFT_AUTHORIZED_DEVICE':
        return source.MINECRAFT_AUTHORIZED_DEVICE;
      case 'SAD':
      case 'SYSTEM_AUTHORIZED_DEVICE':
        return source.SYSTEM_AUTHORIZED_DEVICE;
      case 'NAD':
      case 'NOT_AUTHORIZED_DEVICE':
        return source.NOT_AUTHORIZED_DEVICE;
      default:
        return source.NOT_AUTHORIZED_DEVICE;
    }
  }
}

/** Роль по коду; неизвестную (бэкенд новее фронта) пропускаем, а не роняем разбор токена. */
const knownRole = (code) => {
  const known = role.of(code);
  if (!known) {
    console.warn(`Unknown role code: ${code}`);
  }
  return known;
}

export const parse = (jwt) => {
  return {
    source: jwt.src,
    target: jwt.aud,
    roles: (jwt.rls ?? []).map(knownRole).filter(Boolean)
  }
}
