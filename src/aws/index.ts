import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import { AwsConfig } from "../config";
import { AwsBaseInfra } from "./baseInfra";
import { AwsAppTier } from "./appTier";

export class AwsStack extends pulumi.ComponentResource {
  public readonly webEndpoint: pulumi.Output<string>;
  public readonly webSubnetCidr: pulumi.Output<string>;
  public readonly appSubnetCidr: pulumi.Output<string>;

  constructor(name: string, config: AwsConfig, opts?: pulumi.ComponentResourceOptions) {
    super("custom:aws:Stack", name, {}, opts);

    const provider = new aws.Provider(
      `${name}-provider`,
      {
        region: config.awsRegion as aws.Region,
      },
      { parent: this }
    );

    const baseInfra = new AwsBaseInfra(
      `${name}-base`,
      {
        cidrBlock: config.cidrBlock,
        webSubnetCidr: config.webSubnetCidr,
        appSubnetCidr: config.appSubnetCidr,
        env: config.env,
        allowedSshCidr: config.allowedSshCidr,
      },
      { parent: this, provider }
    );

    const appTier = new AwsAppTier(
      `${name}-app`,
      {
        webSubnetId: baseInfra.webSubnetId,
        webSgId: baseInfra.webSgId,
        instanceType: config.instanceType,
        env: config.env,
      },
      { parent: this, provider }
    );

    this.webEndpoint = appTier.webEndpoint;
    this.webSubnetCidr = pulumi.output(config.webSubnetCidr);
    this.appSubnetCidr = pulumi.output(config.appSubnetCidr);

    this.registerOutputs({});
  }
}
