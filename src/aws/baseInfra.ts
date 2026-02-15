import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";

export interface AwsBaseInfraArgs {
  cidrBlock: string;
  webSubnetCidr: string;
  appSubnetCidr: string;
  env: string;
  allowedSshCidr?: string;
}

export class AwsBaseInfra extends pulumi.ComponentResource {
  public readonly vpcId: pulumi.Output<string>;
  public readonly webSubnetId: pulumi.Output<string>;
  public readonly appSubnetId: pulumi.Output<string>;
  public readonly webSgId: pulumi.Output<string>;
  public readonly appSgId: pulumi.Output<string>;

  constructor(name: string, args: AwsBaseInfraArgs, opts?: pulumi.ComponentResourceOptions) {
    super("custom:aws:BaseInfra", name, {}, opts);

    const vpc = new aws.ec2.Vpc(
      `${name}-vpc`,
      {
        cidrBlock: args.cidrBlock,
        enableDnsHostnames: true,
        enableDnsSupport: true,
        tags: { Name: `${args.env}-vpc` },
      },
      { parent: this }
    );

    const igw = new aws.ec2.InternetGateway(
      `${name}-igw`,
      {
        vpcId: vpc.id,
        tags: { Name: `${args.env}-igw` },
      },
      { parent: this }
    );

    const routeTable = new aws.ec2.RouteTable(
      `${name}-rt`,
      {
        vpcId: vpc.id,
        routes: [{ cidrBlock: "0.0.0.0/0", gatewayId: igw.id }],
        tags: { Name: `${args.env}-rt` },
      },
      { parent: this }
    );

    const webSubnet = new aws.ec2.Subnet(
      `${name}-web-subnet`,
      {
        vpcId: vpc.id,
        cidrBlock: args.webSubnetCidr,
        mapPublicIpOnLaunch: true,
        availabilityZone: aws.getAvailabilityZones().then((azs) => azs.names[0]),
        tags: { Name: `${args.env}-web-subnet` },
      },
      { parent: this }
    );

    const appSubnet = new aws.ec2.Subnet(
      `${name}-app-subnet`,
      {
        vpcId: vpc.id,
        cidrBlock: args.appSubnetCidr,
        mapPublicIpOnLaunch: true,
        availabilityZone: aws.getAvailabilityZones().then((azs) => azs.names[0]),
        tags: { Name: `${args.env}-app-subnet` },
      },
      { parent: this }
    );

    new aws.ec2.RouteTableAssociation(
      `${name}-web-rta`,
      {
        subnetId: webSubnet.id,
        routeTableId: routeTable.id,
      },
      { parent: this }
    );

    new aws.ec2.RouteTableAssociation(
      `${name}-app-rta`,
      {
        subnetId: appSubnet.id,
        routeTableId: routeTable.id,
      },
      { parent: this }
    );

    const webSg = new aws.ec2.SecurityGroup(
      `${name}-web-sg`,
      {
        vpcId: vpc.id,
        ingress: [
          { protocol: "tcp", fromPort: 80, toPort: 80, cidrBlocks: ["0.0.0.0/0"] },
          { protocol: "tcp", fromPort: 443, toPort: 443, cidrBlocks: ["0.0.0.0/0"] },
          ...(args.allowedSshCidr
            ? [
                {
                  protocol: "tcp" as const,
                  fromPort: 22,
                  toPort: 22,
                  cidrBlocks: [args.allowedSshCidr],
                },
              ]
            : []),
        ],
        egress: [{ protocol: "-1", fromPort: 0, toPort: 0, cidrBlocks: ["0.0.0.0/0"] }],
        tags: { Name: `${args.env}-web-sg` },
      },
      { parent: this }
    );

    const appSg = new aws.ec2.SecurityGroup(
      `${name}-app-sg`,
      {
        vpcId: vpc.id,
        egress: [{ protocol: "-1", fromPort: 0, toPort: 0, cidrBlocks: ["0.0.0.0/0"] }],
        tags: { Name: `${args.env}-app-sg` },
      },
      { parent: this }
    );

    new aws.ec2.SecurityGroupRule(
      `${name}-app-sg-rule`,
      {
        type: "ingress",
        fromPort: 80,
        toPort: 80,
        protocol: "tcp",
        sourceSecurityGroupId: webSg.id,
        securityGroupId: appSg.id,
      },
      { parent: this }
    );

    this.vpcId = vpc.id;
    this.webSubnetId = webSubnet.id;
    this.appSubnetId = appSubnet.id;
    this.webSgId = webSg.id;
    this.appSgId = appSg.id;

    this.registerOutputs({});
  }
}
