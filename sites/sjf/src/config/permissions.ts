// Single source of truth shared with the backend (config_sjf/permissions.json)
import permissions_json from '../../config_sjf/permissions.json';

export const permissions: Record<string, string[]> = permissions_json;
