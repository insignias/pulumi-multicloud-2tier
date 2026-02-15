import * as pulumi from "@pulumi/pulumi";
import * as azure from "@pulumi/azure-native";
import * as tls from "@pulumi/tls";

export interface AzureAppTierArgs {
  resourceGroupName: pulumi.Input<string>;
  location: string;
  webSubnetId: pulumi.Input<string>;
  vmSize: string;
  env: string;
}

export class AzureAppTier extends pulumi.ComponentResource {
  public readonly webEndpoint: pulumi.Output<string>;
  public readonly sshPrivateKey: pulumi.Output<string>;

  constructor(name: string, args: AzureAppTierArgs, opts?: pulumi.ComponentResourceOptions) {
    super("custom:azure:AppTier", name, {}, opts);

    const sshKey = new tls.PrivateKey(
      `${name}-ssh`,
      {
        algorithm: "RSA",
        rsaBits: 4096,
      },
      { parent: this }
    );

    const publicIp = new azure.network.PublicIPAddress(
      `${name}-ip`,
      {
        resourceGroupName: args.resourceGroupName,
        location: args.location,
        publicIPAllocationMethod: "Static",
        sku: { name: "Standard" },
      },
      { parent: this }
    );

    const nic = new azure.network.NetworkInterface(
      `${name}-nic`,
      {
        resourceGroupName: args.resourceGroupName,
        location: args.location,
        ipConfigurations: [
          {
            name: "ipconfig",
            subnet: { id: args.webSubnetId },
            publicIPAddress: { id: publicIp.id },
            privateIPAllocationMethod: "Dynamic",
          },
        ],
      },
      { parent: this }
    );

    const cloudInit = `#cloud-config
package_update: true
packages:
  - nginx
runcmd:
  - echo '<html><body><h1>Azure Web Tier - ${args.env}</h1></body></html>' > /var/www/html/index.html
  - systemctl start nginx
  - systemctl enable nginx
`;

    const vm = new azure.compute.VirtualMachine(
      `${name}-vm`,
      {
        resourceGroupName: args.resourceGroupName,
        location: args.location,
        hardwareProfile: { vmSize: args.vmSize },
        networkProfile: {
          networkInterfaces: [{ id: nic.id, primary: true }],
        },
        osProfile: {
          computerName: `${args.env}-web`,
          adminUsername: "azureuser",
          customData: Buffer.from(cloudInit).toString("base64"),
          linuxConfiguration: {
            disablePasswordAuthentication: true,
            ssh: {
              publicKeys: [
                {
                  path: "/home/azureuser/.ssh/authorized_keys",
                  keyData: sshKey.publicKeyOpenssh,
                },
              ],
            },
          },
        },
        storageProfile: {
          imageReference: {
            publisher: "Canonical",
            offer: "0001-com-ubuntu-server-jammy",
            sku: "22_04-lts-arm64",
            version: "latest",
          },
          osDisk: {
            createOption: "FromImage",
            managedDisk: { storageAccountType: "Standard_LRS" },
          },
        },
        identity: {
          type: "SystemAssigned",
        },
      },
      { parent: this }
    );

    new azure.compute.VirtualMachineExtension(
      `${name}-aad-login`,
      {
        resourceGroupName: args.resourceGroupName,
        vmName: vm.name,
        location: args.location,
        publisher: "Microsoft.Azure.ActiveDirectory",
        type: "AADSSHLoginForLinux",
        typeHandlerVersion: "1.0",
        autoUpgradeMinorVersion: true,
      },
      { parent: this }
    );

    this.webEndpoint = pulumi.interpolate`http://${publicIp.ipAddress}`;
    this.sshPrivateKey = sshKey.privateKeyOpenssh;
    this.registerOutputs({});
  }
}
