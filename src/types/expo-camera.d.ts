declare module 'expo-camera' {
  import * as React from 'react';

  export type CameraType = 'back' | 'front';

  export interface PermissionResponse {
    status: 'granted' | 'denied' | 'undetermined';
    granted?: boolean;
  }

  export function useCameraPermissions(): [PermissionResponse | null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>];

  export interface TakePictureOptions {
    quality?: number;
    base64?: boolean;
  }

  export interface TakePictureResult {
    uri: string;
    width?: number;
    height?: number;
    exif?: any;
    base64?: string;
  }

  export interface CameraProps extends React.ComponentProps<any> {
    style?: any;
    type?: CameraType | string;
  }

  // The runtime exports a `Camera` object with permission helpers and a separate `CameraView` component.
  export const Camera: {
    getCameraPermissionsAsync: () => Promise<PermissionResponse>;
    requestCameraPermissionsAsync: () => Promise<PermissionResponse>;
    getMicrophonePermissionsAsync: () => Promise<PermissionResponse>;
    requestMicrophonePermissionsAsync: () => Promise<PermissionResponse>;
    scanFromURLAsync: (url: string, barcodeTypes?: string[]) => Promise<any[]>;
  };

  export class CameraView extends React.Component<CameraProps> {
    takePictureAsync(options?: TakePictureOptions): Promise<TakePictureResult>;
  }
}
