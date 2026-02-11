export type EntityType = 'light' | 'switch' | 'climate' | 'cover' | 'media_player' | 'sensor' | 'binary_sensor';

export interface Room {
  id: string;
  name: string;
  icon?: string;
  sortOrder: number;
  entities: RoomEntity[];
}

export interface RoomEntity {
  id: string;
  roomId: string;
  entityId: string;
  entityType: EntityType;
  displayName: string;
  icon?: string;
  sortOrder: number;
}

export interface Scene {
  id: string;
  name: string;
  icon?: string;
  haSceneId: string;
  roomId?: string;
}

export interface HAConfig {
  id: string;
  url: string;
  isConnected: boolean;
  lastConnectedAt?: string;
}

export interface DeviceState {
  entityId: string;
  state: string;
  attributes: Record<string, unknown>;
  lastChanged: string;
}
