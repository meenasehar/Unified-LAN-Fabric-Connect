import axios, { AxiosInstance } from 'axios';

interface RuckusConfig {
  clientId: string;
  clientSecret: string;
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
  private clientId: string;
  private clientSecret: string;
  private tenantId: string;
  private accessToken?: string;
  private tokenExpiry?: Date;

  constructor(config: RuckusConfig & { tenantId?: string }) {
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.tenantId = config.tenantId || '';
    
    // Normalize the controller URL to ensure it has https:// and api. subdomain
    let controllerUrl = config.controllerUrl.trim();
    
    // Ensure URL has https:// prefix
    if (!controllerUrl.startsWith('http://') && !controllerUrl.startsWith('https://')) {
      controllerUrl = `https://${controllerUrl}`;
    }
    
    // Ensure it has the api. subdomain for Ruckus Cloud
    if (controllerUrl.includes('ruckus.cloud') && !controllerUrl.includes('api.ruckus.cloud')) {
      controllerUrl = controllerUrl.replace('ruckus.cloud', 'api.ruckus.cloud');
    }
    
    this.client = axios.create({
      baseURL: controllerUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      }
    });
  }

  private async ensureAuthenticated(): Promise<void> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      console.log('🔑 Using cached access token');
      return;
    }

    console.log('🔐 Attempting OAuth authentication...');
    console.log('  Client ID:', this.clientId);
    console.log('  Tenant ID:', this.tenantId);

    try {
      // OAuth endpoint is on ruckus.cloud (not api.ruckus.cloud)
      const oauthUrl = `https://ruckus.cloud/oauth2/token/${this.tenantId}`;
      console.log('  OAuth URL:', oauthUrl);
      
      const response = await axios.post(
        oauthUrl,
        new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.clientId,
          client_secret: this.clientSecret,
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
      console.log('  Token expires in:', expiresIn, 'seconds');
    } catch (error: any) {
      console.error('❌ Ruckus OAuth failed:');
      console.error('  Status:', error.response?.status);
      console.error('  Response:', JSON.stringify(error.response?.data, null, 2));
      throw new Error(`OAuth authentication failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async discoverDevices(): Promise<DeviceScanResult[]> {
    await this.ensureAuthenticated();

    const endpoint = `/venues/aps/query`;
    const fullUrl = `${this.client.defaults.baseURL}${endpoint}`;
    console.log(`🔍 Attempting AP discovery: ${fullUrl}`);

    try {
      const response = await this.client.post(endpoint, {
        page: 1,
        limit: 200
      });
      
      const devices = response.data?.data || response.data || [];
      console.log(`📡 Discovered ${devices.length} Ruckus access points`);
      console.log('Response data:', JSON.stringify(response.data, null, 2));
      return devices;
    } catch (error: any) {
      const errorDetails = error.response?.data || error.message;
      console.error('❌ AP discovery failed:');
      console.error('  URL:', fullUrl);
      console.error('  Status:', error.response?.status);
      console.error('  Response:', JSON.stringify(errorDetails, null, 2));
      
      // Check if it's a 404 and provide helpful message
      if (error.response?.status === 404) {
        const errorMsg = errorDetails?.errors?.[0]?.message || errorDetails?.message || 'Endpoint not found';
        throw new Error(`API endpoint not found (404): ${errorMsg}. The tenant may not have Wi-Fi management enabled, or the API path may be incorrect.`);
      }
      
      throw new Error(`Device discovery failed: ${errorDetails?.errors?.[0]?.message || errorDetails?.message || error.message}`);
    }
  }

  async discoverSwitches(): Promise<DeviceScanResult[]> {
    await this.ensureAuthenticated();

    const endpoint = `/venues/switches/query`;
    const fullUrl = `${this.client.defaults.baseURL}${endpoint}`;
    console.log(`🔍 Attempting switch discovery: ${fullUrl}`);

    try {
      const response = await this.client.post(endpoint, {
        page: 1,
        limit: 200
      });
      
      const devices = response.data?.data || response.data || [];
      console.log(`📡 Discovered ${devices.length} Ruckus switches`);
      console.log('Response data:', JSON.stringify(response.data, null, 2));
      return devices;
    } catch (error: any) {
      const errorDetails = error.response?.data || error.message;
      console.error('❌ Switch discovery failed:');
      console.error('  URL:', fullUrl);
      console.error('  Status:', error.response?.status);
      console.error('  Response:', JSON.stringify(errorDetails, null, 2));
      
      // Check if it's a 404 and provide helpful message
      if (error.response?.status === 404) {
        const errorMsg = errorDetails?.errors?.[0]?.message || errorDetails?.message || 'Endpoint not found';
        throw new Error(`API endpoint not found (404): ${errorMsg}. The tenant may not have switch management enabled, or the API path may be incorrect.`);
      }
      
      throw new Error(`Switch discovery failed: ${errorDetails?.errors?.[0]?.message || errorDetails?.message || error.message}`);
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

  async discoverWirelessNetworks(): Promise<any[]> {
    await this.ensureAuthenticated();

    const endpoint = `/wifiNetworks/query`;
    const fullUrl = `${this.client.defaults.baseURL}${endpoint}`;
    console.log(`🔍 Attempting wireless network discovery: ${fullUrl}`);

    try {
      const response = await this.client.post(endpoint, {});
      
      // Handle different response formats
      let networks = response.data;
      if (Array.isArray(response.data?.data)) {
        networks = response.data.data;
      } else if (Array.isArray(response.data)) {
        networks = response.data;
      } else {
        networks = [];
      }

      console.log(`📡 Discovered ${networks.length} wireless networks (WLANs/SSIDs)`);
      console.log('Response data:', JSON.stringify(response.data, null, 2));
      return networks;
    } catch (error: any) {
      const errorDetails = error.response?.data || error.message;
      console.error('❌ Wireless network discovery failed:');
      console.error('  URL:', fullUrl);
      console.error('  Status:', error.response?.status);
      console.error('  Response:', JSON.stringify(errorDetails, null, 2));
      
      // Check if it's a 404 and provide helpful message
      if (error.response?.status === 404) {
        const errorMsg = errorDetails?.errors?.[0]?.message || errorDetails?.message || 'Endpoint not found';
        throw new Error(`API endpoint not found (404): ${errorMsg}. The WLAN management endpoint may not be available for this tenant.`);
      }
      
      throw new Error(`Wireless network discovery failed: ${errorDetails?.errors?.[0]?.message || errorDetails?.message || error.message}`);
    }
  }

  async getWirelessNetworkDetails(networkId: string): Promise<any> {
    await this.ensureAuthenticated();

    const endpoint = `/wifiNetworks/${networkId}`;
    const fullUrl = `${this.client.defaults.baseURL}${endpoint}`;
    console.log(`🔍 Fetching detailed network configuration: ${fullUrl}`);

    try {
      const response = await this.client.get(endpoint);
      console.log(`✅ Retrieved full network configuration`);
      console.log('Full response:', JSON.stringify(response.data, null, 2));
      return response.data;
    } catch (error: any) {
      const errorDetails = error.response?.data || error.message;
      console.error('❌ Failed to get network details:');
      console.error('  URL:', fullUrl);
      console.error('  Status:', error.response?.status);
      console.error('  Response:', JSON.stringify(errorDetails, null, 2));
      
      throw new Error(`Failed to get network details: ${errorDetails?.errors?.[0]?.message || errorDetails?.message || error.message}`);
    }
  }

  async getAPWirelessNetworks(apIdentifier: string): Promise<any> {
    await this.ensureAuthenticated();

    console.log(`🔍 Finding wireless networks for AP: ${apIdentifier}`);

    try {
      // Step 1: Find the AP by name or serial number
      const apsResponse = await this.client.post('/venues/aps/query', {
        page: 1,
        limit: 200
      });

      const aps = apsResponse.data?.data || apsResponse.data || [];
      const targetAp = aps.find((ap: any) => 
        ap.name === apIdentifier || 
        ap.serialNumber === apIdentifier ||
        ap.macAddress === apIdentifier
      );

      if (!targetAp) {
        throw new Error(`AP '${apIdentifier}' not found`);
      }

      console.log(`✅ Found AP: ${targetAp.name} (${targetAp.serialNumber})`);
      console.log(`  AP Group ID: ${targetAp.apGroupId}`);
      console.log(`  Venue ID: ${targetAp.venueId}`);

      // Step 2: Get all wireless networks
      const networksResponse = await this.client.post('/wifiNetworks/query', {});
      
      let allNetworks = networksResponse.data;
      if (Array.isArray(networksResponse.data?.data)) {
        allNetworks = networksResponse.data.data;
      } else if (!Array.isArray(networksResponse.data)) {
        allNetworks = [];
      }

      // Step 3: Filter networks that are assigned to this AP's group
      const attachedNetworks = allNetworks.filter((network: any) => {
        if (!network.venueApGroups || !Array.isArray(network.venueApGroups)) {
          return false;
        }
        
        return network.venueApGroups.some((group: any) => 
          group.venueId === targetAp.venueId && 
          (group.apGroupIds?.includes(targetAp.apGroupId) || group.isAllApGroups)
        );
      });

      console.log(`📡 Found ${attachedNetworks.length} wireless networks attached to AP ${apIdentifier}`);

      return {
        ap: targetAp,
        networks: attachedNetworks,
        networkCount: attachedNetworks.length
      };
    } catch (error: any) {
      const errorDetails = error.response?.data || error.message;
      console.error('❌ Failed to get AP wireless networks:');
      console.error('  Error:', errorDetails);
      throw new Error(`Failed to get wireless networks for AP: ${errorDetails?.errors?.[0]?.message || errorDetails?.message || error.message}`);
    }
  }

  // Dynamic API executor - can make any API call based on specification
  async executeDynamicAPI(apiSpec: {
    method: string;
    endpoint: string;
    pathParams?: Record<string, string>;
    payload?: any;
  }): Promise<any> {
    await this.ensureAuthenticated();

    let endpoint = apiSpec.endpoint;
    
    // Replace path parameters if provided
    if (apiSpec.pathParams) {
      Object.entries(apiSpec.pathParams).forEach(([key, value]) => {
        endpoint = endpoint.replace(`{${key}}`, value);
      });
    }

    const fullUrl = `${this.client.defaults.baseURL}${endpoint}`;
    console.log(`🔧 Dynamic API Call: ${apiSpec.method} ${fullUrl}`);
    if (apiSpec.payload) {
      console.log('  Payload:', JSON.stringify(apiSpec.payload, null, 2));
    }

    try {
      let response;
      
      switch (apiSpec.method.toUpperCase()) {
        case 'GET':
          response = await this.client.get(endpoint);
          break;
        case 'POST':
          response = await this.client.post(endpoint, apiSpec.payload || {});
          break;
        case 'PATCH':
          response = await this.client.patch(endpoint, apiSpec.payload || {});
          break;
        case 'PUT':
          response = await this.client.put(endpoint, apiSpec.payload || {});
          break;
        case 'DELETE':
          response = await this.client.delete(endpoint);
          break;
        default:
          throw new Error(`Unsupported HTTP method: ${apiSpec.method}`);
      }

      console.log(`✅ API call successful`);
      return response.data;
    } catch (error: any) {
      const errorDetails = error.response?.data || error.message;
      console.error('❌ Dynamic API call failed:');
      console.error('  URL:', fullUrl);
      console.error('  Method:', apiSpec.method);
      console.error('  Status:', error.response?.status);
      console.error('  Response:', JSON.stringify(errorDetails, null, 2));
      
      throw new Error(`API call failed: ${errorDetails?.errors?.[0]?.message || errorDetails?.message || error.message}`);
    }
  }
}

export function createRuckusClient(): RuckusAPIClient {
  const clientId = process.env.RUCKUS_CLIENT_ID;
  const clientSecret = process.env.RUCKUS_API_KEY; // API key is actually the client secret
  let controllerUrl = process.env.RUCKUS_CONTROLLER_URL || '';
  const tenantId = process.env.RUCKUS_TENANT_ID;

  if (!clientId || !clientSecret || !controllerUrl || !tenantId) {
    throw new Error('Ruckus API credentials not configured (missing client ID, client secret, URL, or Tenant ID)');
  }

  // Fix common URL issues
  controllerUrl = controllerUrl.trim();
  
  // Ensure URL has https:// prefix
  if (!controllerUrl.startsWith('http://') && !controllerUrl.startsWith('https://')) {
    controllerUrl = `https://${controllerUrl}`;
  }
  
  // Ensure it has the api. subdomain for Ruckus Cloud
  if (controllerUrl.includes('ruckus.cloud') && !controllerUrl.includes('api.ruckus.cloud')) {
    controllerUrl = controllerUrl.replace('ruckus.cloud', 'api.ruckus.cloud');
  }

  console.log(`🔗 Ruckus API URL: ${controllerUrl}`);
  console.log(`🆔 Tenant ID: ${tenantId}`);
  console.log(`🔑 Client ID: ${clientId}`);

  return new RuckusAPIClient({
    clientId,
    clientSecret,
    controllerUrl,
    tenantId
  });
}
