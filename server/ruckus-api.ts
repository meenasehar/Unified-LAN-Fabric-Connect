import axios, { AxiosInstance } from 'axios';

interface RuckusConfig {
  apiKey: string;
  controllerUrl: string;
}

interface RuckusDevice {
  serialNumber: string;
  name: string;
  model?: string;
  venueId?: string;
  status?: string;
}

interface DeviceScanResult {
  deviceEuid: string;
  deviceName: string;
  networkType?: string;
  status?: string;
}

export class RuckusAPIClient {
  private client: AxiosInstance;
  private apiKey: string;
  private accessToken?: string;
  private tokenExpiry?: Date;

  constructor(config: RuckusConfig) {
    this.apiKey = config.apiKey;
    this.client = axios.create({
      baseURL: config.controllerUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      }
    });
  }

  private async ensureAuthenticated(): Promise<void> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return;
    }

    try {
      const response = await this.client.get('/v1/oauth/token', {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      this.accessToken = response.data.access_token;
      const expiresIn = response.data.expires_in || 3600;
      this.tokenExpiry = new Date(Date.now() + (expiresIn * 1000));
      
      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;
    } catch (error: any) {
      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.apiKey}`;
    }
  }

  async discoverDevices(): Promise<DeviceScanResult[]> {
    await this.ensureAuthenticated();

    try {
      const response = await this.client.get('/app/v1/device');
      return response.data || [];
    } catch (error: any) {
      console.error('Failed to discover devices:', error.message);
      throw new Error(`Device discovery failed: ${error.message}`);
    }
  }

  async scanGateway(gatewayEuid: string): Promise<any> {
    await this.ensureAuthenticated();

    try {
      await this.client.post(`/app/v1/gateway/${gatewayEuid}/scan/start`);
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const response = await this.client.get(`/app/v1/gateway/${gatewayEuid}/scan/devices`);
      return response.data;
    } catch (error: any) {
      console.error('Gateway scan failed:', error.message);
      throw new Error(`Gateway scan failed: ${error.message}`);
    }
  }

  async onboardDevice(device: {
    deviceEuid: string;
    deviceName: string;
    gatewayEuid?: string;
    networkType?: string;
    venueId?: string;
    serialNumber?: string;
    model?: string;
  }): Promise<any> {
    await this.ensureAuthenticated();

    try {
      if (device.serialNumber && device.venueId) {
        const response = await this.client.post('/api/wifi/ap', {
          serialNumber: device.serialNumber,
          name: device.deviceName,
          venueId: device.venueId,
          model: device.model
        });
        return response.data;
      }

      const response = await this.client.post('/app/v1/device', {
        device_euid: device.deviceEuid,
        device_name: device.deviceName,
        gateway_euid: device.gatewayEuid,
        network_type: device.networkType || 'wifi',
        blacklist: false
      });
      return response.data;
    } catch (error: any) {
      console.error('Device onboarding failed:', error.message);
      throw new Error(`Device onboarding failed: ${error.message}`);
    }
  }

  async getDeviceHealth(deviceEuid: string): Promise<any> {
    await this.ensureAuthenticated();

    try {
      const response = await this.client.get(`/app/v1/device/${deviceEuid}`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to get device health:', error.message);
      throw new Error(`Device health check failed: ${error.message}`);
    }
  }

  async updateDevice(deviceEuid: string, updates: Partial<{
    deviceName: string;
    blacklist: boolean;
  }>): Promise<any> {
    await this.ensureAuthenticated();

    try {
      const response = await this.client.put(`/app/v1/device/${deviceEuid}`, {
        device_name: updates.deviceName,
        blacklist: updates.blacklist
      });
      return response.data;
    } catch (error: any) {
      console.error('Device update failed:', error.message);
      throw new Error(`Device update failed: ${error.message}`);
    }
  }

  async getVenues(): Promise<any[]> {
    await this.ensureAuthenticated();

    try {
      const response = await this.client.get('/api/venue');
      return response.data || [];
    } catch (error: any) {
      console.error('Failed to get venues:', error.message);
      return [];
    }
  }

  async createVenue(venue: {
    name: string;
    address?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<any> {
    await this.ensureAuthenticated();

    try {
      const response = await this.client.post('/api/venue', venue);
      return response.data;
    } catch (error: any) {
      console.error('Venue creation failed:', error.message);
      throw new Error(`Venue creation failed: ${error.message}`);
    }
  }
}

export function createRuckusClient(): RuckusAPIClient {
  const apiKey = process.env.RUCKUS_API_KEY;
  const controllerUrl = process.env.RUCKUS_CONTROLLER_URL;

  if (!apiKey || !controllerUrl) {
    throw new Error('Ruckus API credentials not configured');
  }

  return new RuckusAPIClient({
    apiKey,
    controllerUrl
  });
}
