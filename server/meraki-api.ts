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

  async getNetworkWirelessSSID(networkId: string, ssidNumber: number) {
    try {
      const response = await this.client.get(`/networks/${networkId}/wireless/ssids/${ssidNumber}`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get wireless SSID: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async updateNetworkWirelessSSID(networkId: string, ssidNumber: string | number, config: any) {
    try {
      const response = await this.client.put(`/networks/${networkId}/wireless/ssids/${ssidNumber}`, config);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to update wireless SSID: ${error.response?.data?.errors?.[0]?.message || error.message}`);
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

  async getOrganizationDevicesStatuses(organizationId: string) {
    try {
      const response = await this.client.get(`/organizations/${organizationId}/devices/statuses`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get device statuses: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async getNetworkWirelessConnectionStats(networkId: string) {
    try {
      const response = await this.client.get(`/networks/${networkId}/wireless/connectionStats`);
      return response.data;
    } catch (error: any) {
      console.error('Meraki API error:', error.response?.data || error.message);
      throw new Error(`Failed to get wireless connection stats: ${error.response?.data?.errors?.[0]?.message || error.message}`);
    }
  }

  async executeDynamicAPI(apiSpec: {
    method: string;
    endpoint: string;
    pathParams?: Record<string, string>;
    payload?: any;
  }): Promise<any> {
    try {
      let endpoint = apiSpec.endpoint;
      
      // Replace path parameters if provided
      if (apiSpec.pathParams) {
        Object.entries(apiSpec.pathParams).forEach(([key, value]) => {
          endpoint = endpoint.replace(`{${key}}`, value);
        });
      }

      console.log(`🔧 Dynamic Meraki API Call: ${apiSpec.method} ${endpoint}`);
      if (apiSpec.payload) {
        console.log('  Payload:', JSON.stringify(apiSpec.payload, null, 2));
      }

      let response;
      const url = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

      switch (apiSpec.method.toUpperCase()) {
        case 'GET':
          response = await this.client.get(url, { params: apiSpec.payload });
          break;
        case 'POST':
          response = await this.client.post(url, apiSpec.payload);
          break;
        case 'PUT':
          response = await this.client.put(url, apiSpec.payload);
          break;
        case 'DELETE':
          response = await this.client.delete(url, { data: apiSpec.payload });
          break;
        case 'PATCH':
          response = await this.client.patch(url, apiSpec.payload);
          break;
        default:
          throw new Error(`Unsupported HTTP method: ${apiSpec.method}`);
      }

      console.log('✅ API call successful');
      return response.data;
    } catch (error: any) {
      console.error('❌ Dynamic Meraki API call failed:');
      console.error('  URL:', apiSpec.endpoint);
      console.error('  Method:', apiSpec.method);
      console.error('  Status:', error.response?.status);
      console.error('  Response:', JSON.stringify(error.response?.data, null, 2));
      
      const errorMessage = error.response?.data?.errors?.[0]?.message || error.message;
      throw new Error(`API call failed: ${errorMessage}`);
    }
  }
}
