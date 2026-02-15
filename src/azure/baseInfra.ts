import * as pulumi from "@pulumi/pulumi";
import * as azure from "@pulumi/azure-native";

export interface AzureBaseInfraArgs {
  location: string;
  vnetCidr: string;
  webSubnetCidr: string;
  appSubnetCidr: string;
  env: string;
  allowedSshCidr?: string;
}

export class AzureBaseInfra extends pulumi.ComponentResource {
  public readonly resourceGroupName: pulumi.Output<string>;
  public readonly vnetId: pulumi.Output<string>;
  public readonly webSubnetId: pulumi.Output<string>;
  public readonly appSubnetId: pulumi.Output<string>;

  constructor(name: string, args: AzureBaseInfraArgs, opts?: pulumi.ComponentResourceOptions) {
    super("custom:azure:BaseInfra", name, {}, opts);

    const resourceGroup = new azure.resources.ResourceGroup(
      `${name}-rg`,
      {
        location: args.location,
        resourceGroupName: `${args.env}-rg`,
      },
      { parent: this }
    );

    const webNsg = new azure.network.NetworkSecurityGroup(
      `${name}-web-nsg`,
      {
        resourceGroupName: resourceGroup.name,
        location: args.location,
        securityRules: [
          ...(args.allowedSshCidr
            ? [
                {
                  name: "allow-ssh",
                  priority: 100,
                  direction: "Inbound" as const,
                  access: "Allow" as const,
                  protocol: "Tcp" as const,
                  sourcePortRange: "*",
                  destinationPortRange: "22",
                  sourceAddressPrefix: args.allowedSshCidr,
                  destinationAddressPrefix: "*",
                },
              ]
            : []),
          {
            name: "allow-http",
            priority: 110,
            direction: "Inbound",
            access: "Allow",
            protocol: "Tcp",
            sourcePortRange: "*",
            destinationPortRange: "80",
            sourceAddressPrefix: "*",
            destinationAddressPrefix: "*",
          },
          {
            name: "allow-https",
            priority: 120,
            direction: "Inbound",
            access: "Allow",
            protocol: "Tcp",
            sourcePortRange: "*",
            destinationPortRange: "443",
            sourceAddressPrefix: "*",
            destinationAddressPrefix: "*",
          },
        ],
      },
      { parent: this }
    );

    const appNsg = new azure.network.NetworkSecurityGroup(
      `${name}-app-nsg`,
      {
        resourceGroupName: resourceGroup.name,
        location: args.location,
        securityRules: [
          {
            name: "allow-http-from-web",
            priority: 100,
            direction: "Inbound",
            access: "Allow",
            protocol: "Tcp",
            sourcePortRange: "*",
            destinationPortRange: "80",
            sourceAddressPrefix: args.webSubnetCidr,
            destinationAddressPrefix: "*",
          },
        ],
      },
      { parent: this }
    );

    const vnet = new azure.network.VirtualNetwork(
      `${name}-vnet`,
      {
        resourceGroupName: resourceGroup.name,
        location: args.location,
        addressSpace: { addressPrefixes: [args.vnetCidr] },
      },
      { parent: this }
    );

    const webSubnet = new azure.network.Subnet(
      `${name}-web-subnet`,
      {
        resourceGroupName: resourceGroup.name,
        virtualNetworkName: vnet.name,
        addressPrefix: args.webSubnetCidr,
        networkSecurityGroup: { id: webNsg.id },
      },
      { parent: this }
    );

    const appSubnet = new azure.network.Subnet(
      `${name}-app-subnet`,
      {
        resourceGroupName: resourceGroup.name,
        virtualNetworkName: vnet.name,
        addressPrefix: args.appSubnetCidr,
        networkSecurityGroup: { id: appNsg.id },
      },
      { parent: this }
    );

    this.resourceGroupName = resourceGroup.name;
    this.vnetId = vnet.id;
    this.webSubnetId = webSubnet.id;
    this.appSubnetId = appSubnet.id;

    this.registerOutputs({});
  }
}
