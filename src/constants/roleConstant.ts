export const ROLE_SUPER_ADMIN = 1;
export const ROLE_ADMIN = 2;
export const ROLE_PASTOR_LEADER = 3;
export const ROLE_OVERSEER = 8;

/**
 * Role không gắn với 1 church cụ thể (không có church_id): khi mở church detail nào đó
 * thì lưu lại làm church context cho các trang "Church Planting Projections".
 */
export const CHURCH_PLANTING_CONTEXT_ROLE_IDS = [
  ROLE_SUPER_ADMIN,
  ROLE_ADMIN,
  ROLE_OVERSEER,
];
