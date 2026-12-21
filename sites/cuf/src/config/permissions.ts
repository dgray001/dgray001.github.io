// Single source of truth shared with the backend (config_cuf/permissions.json)
import permissions_json from '../../config_cuf/permissions.json';

export const permissions: Record<string, string[]> = permissions_json;
