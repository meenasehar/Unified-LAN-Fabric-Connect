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
  private tenantId: string;
  private accessToken?: string;
  private tokenExpiry?: Date;

  constructor(config: RuckusConfig & { tenantId?: string }) {
    this.apiKey = config.apiKey;
    this.tenantId = config.tenantId || '';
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
      const response = await this.client.post(`/oauth2/token/${this.tenantId}`, 
        new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.apiKey.split(':')[0] || this.apiKey,
          client_secret: this.apiKey.split(':')[1] || this.apiKey,
        }).toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      this.accessToken = response.data.access_token;
      const expiresIn = response.data.expires_in || 3600;
      this.tokenExpiry = new Date(Date.now() + (expiresIn * 1000));
      
      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;
      console.log('✅ Ruckus Cloud authenticated successfully');
    } catch (error: any) {
      console.error('Ruckus auth failed:', error.response?.data || error.message);
      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.apiKey}`;
    }
  }

  async discoverDevices(): Promise<DeviceScanResult[]> {
    await this.ensureAuthenticated();

    try {
      const response = await this.client.get(`/api/tenant/${this.tenantId}/wifi/ap`);
      const devices = response.data || [];
      console.log(`📡 Discovered ${devices.length} Ruckus devices`);
      return devices;
    } catch (error: any) {
      console.error('Failed to discover devices:', error.response?.data || error.message);
      throw new Error(`Device discovery failed: ${error.response?.data?.message || error.message}`);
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
      const response = await this.client.get(`/api/tenant/${this.tenantId}/venue`);
      return response.data || [];
    } catch (error: any) {
      console.error('Failed to get venues:', error.response?.data || error.message);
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
      const response = await this.client.post(`/api/tenant/${this.tenantId}/venue`, venue);
      return response.data;
    } catch (error: any) {
      console.error('Venue creation failed:', error.response?.data || error.message);
      throw new Error(`Venue creation failed: ${error.response?.data?.message || error.message}`);
    }
  }
}

export function createRuckusClient(): RuckusAPIClient {
  const apiKey = process.env.RUCKUS_API_KEY;
  let controllerUrl = process.env.RUCKUS_CONTROLLER_URL;
  const tenantId = process.env.RUCKUS_TENANT_ID;

  if (!apiKey || !controllerUrl || !tenantId) {
    throw new Error('Ruckus API credentials not configured (missing API key, URL, or Tenant ID)');
  }

  // Ensure URL has https:// prefix
  if (!controllerUrl.startsWith('http://') && !controllerUrl.startsWith('https://')) {
    controllerUrl = `https://${controllerUrl}`;
  }

  console.log(`🔗 Ruckus API URL: ${controllerUrl}`);
  console.log(`🆔 Tenant ID: ${tenantId}`);

  return new RuckusAPIClient({
    apiKey,
    controllerUrl,
    tenantId
  });
}
