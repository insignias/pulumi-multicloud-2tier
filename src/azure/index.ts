import * as pulumi from "@pulumi/pulumi";
import { AzureConfig } from "../config";
import { AzureBaseInfra } from "./baseInfra";
import { AzureAppTier } from "./appTier";

export class AzureStack extends pulumi.ComponentResource {
  public readonly webEndpoint: pulumi.Output<string>;
  public readonly webSubnetCidr: pulumi.Output<string>;
  public readonly appSubnetCidr: pulumi.Output<string>;
  public readonly sshPrivateKey: pulumi.Output<string>;

  constructor(name: string, config: AzureConfig, opts?: pulumi.ComponentResourceOptions) {
    super("custom:azure:Stack", name, {}, opts);

    const baseInfra = new AzureBaseInfra(
      `${name}-base`,
      {
        location: config.azureLocation,
        vnetCidr: config.vnetCidr,
        webSubnetCidr: config.webSubnetCidr,
        appSubnetCidr: config.appSubnetCidr,
        env: config.env,
        allowedSshCidr: config.allowedSshCidr,
      },
      { parent: this }
    );

    const appTier = new AzureAppTier(
      `${name}-app`,
      {
        resourceGroupName: baseInfra.resourceGroupName,
        location: config.azureLocation,
        webSubnetId: baseInfra.webSubnetId,
        vmSize: config.vmSize,
        env: config.env,
      },
      { parent: this }
    );

    this.webEndpoint = appTier.webEndpoint;
    this.webSubnetCidr = pulumi.output(config.webSubnetCidr);
    this.appSubnetCidr = pulumi.output(config.appSubnetCidr);
    this.sshPrivateKey = appTier.sshPrivateKey;

    this.registerOutputs({});
  }
}
