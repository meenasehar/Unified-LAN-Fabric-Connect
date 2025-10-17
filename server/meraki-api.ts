import axios, { AxiosInstance } from 'axios';

interface MerakiConfig {
  apiKey: string;
}

export class MerakiAPIClient {
  private client: AxiosInstance;
  private apiKey: string;

  constructor(config: MerakiConfig) {
    this.apiKey = config.apiKey;
    this.client = axios.create({
      baseURL: 'https://api.meraki.com/api/v1',
      timeout: 30000,
      headers: {
        'X-Cisco-Meraki-API-Key': this.apiKey,
        'Content-Type': 'application/json',
      }
    });
  }

  async getOrganizations() {
    try {
      const response = await this.client.get('/organizations');
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get organizations: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async getOrganizationNetworks(organizationId: string) {
    try {
      const response = await this.client.get(`/organizations/${organizationId}/networks`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get networks: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async getOrganizationDevices(organizationId: string) {
    try {
      const response = await this.client.get(`/organizations/${organizationId}/devices`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get devices: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async getNetworkDevices(networkId: string) {
    try {
      const response = await this.client.get(`/networks/${networkId}/devices`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get network devices: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async getNetworkClients(networkId: string) {
    try {
      const response = await this.client.get(`/networks/${networkId}/clients`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get network clients: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async getNetworkWirelessSSIDs(networkId: string) {
    try {
      const response = await this.client.get(`/networks/${networkId}/wireless/ssids`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get wireless SSIDs: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async getDevice(serial: string) {
    try {
      const response = await this.client.get(`/devices/${serial}`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get device: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async getDeviceClients(serial: string) {
    try {
      const response = await this.client.get(`/devices/${serial}/clients`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get device clients: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async executeDynamicAPI(method: string, endpoint: string, payload?: any): Promise<any> {
    try {
      console.log(`🔧 Dynamic Meraki API Call: ${method} ${endpoint}`);
      if (payload) {
        console.log('  Payload:', JSON.stringify(payload, null, 2));
      }

      let response;
      const url = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

      switch (method.toUpperCase()) {
        case 'GET':
          response = await this.client.get(url, { params: payload });
          break;
        case 'POST':
          response = await this.client.post(url, payload);
          break;
        case 'PUT':
          response = await this.client.put(url, payload);
          break;
        case 'DELETE':
          response = await this.client.delete(url, { data: payload });
          break;
        case 'PATCH':
          response = await this.client.patch(url, payload);
          break;
        default:
          throw new Error(`Unsupported HTTP method: ${method}`);
      }

      console.log('✅ API call successful');
      return response.data;
    } catch (error: any) {
      console.error('❌ Dynamic Meraki API call failed:');
      console.error('  URL:', endpoint);
      console.error('  Method:', method);
      console.error('  Status:', error.response?.status);
      console.error('  Response:', JSON.stringify(error.response?.data, null, 2));
      
      const errorMessage = error.response?.data?.errors?.[0]?.message || error.message;
      throw new Error(`API call failed: ${errorMessage}`);
    }
  }
}
