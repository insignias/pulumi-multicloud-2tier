import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";

export interface AwsAppTierArgs {
  webSubnetId: pulumi.Input<string>;
  webSgId: pulumi.Input<string>;
  instanceType: string;
  env: string;
}

export class AwsAppTier extends pulumi.ComponentResource {
  public readonly webEndpoint: pulumi.Output<string>;

  constructor(name: string, args: AwsAppTierArgs, opts?: pulumi.ComponentResourceOptions) {
    super("custom:aws:AppTier", name, {}, opts);

    const ami = aws.ec2.getAmi({
      mostRecent: true,
      owners: ["amazon"],
      filters: [{ name: "name", values: ["amzn2-ami-hvm-*-x86_64-gp2"] }],
    });

    const role = new aws.iam.Role(
      `${name}-role`,
      {
        assumeRolePolicy: JSON.stringify({
          Version: "2012-10-17",
          Statement: [
            {
              Action: "sts:AssumeRole",
              Effect: "Allow",
              Principal: { Service: "ec2.amazonaws.com" },
            },
          ],
        }),
        managedPolicyArns: ["arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"],
        tags: { Name: `${args.env}-web-role` },
      },
      { parent: this }
    );

    const instanceProfile = new aws.iam.InstanceProfile(
      `${name}-profile`,
      {
        role: role.name,
      },
      { parent: this }
    );

    const userData = `#!/bin/bash
set -x
exec > >(tee /var/log/user-data.log)
exec 2>&1

yum update -y
amazon-linux-extras install nginx1 -y
mkdir -p /usr/share/nginx/html
echo '<html><body><h1>AWS Web Tier - ${args.env}</h1></body></html>' > /usr/share/nginx/html/index.html
systemctl start nginx
systemctl enable nginx
`;

    const webInstance = new aws.ec2.Instance(
      `${name}-web`,
      {
        instanceType: args.instanceType,
        ami: ami.then((a) => a.id),
        subnetId: args.webSubnetId,
        vpcSecurityGroupIds: [args.webSgId],
        iamInstanceProfile: instanceProfile.name,
        userData: userData,
        tags: { Name: `${args.env}-web` },
        metadataOptions: {
          httpTokens: "required",
          httpPutResponseHopLimit: 1,
        },
      },
      { parent: this }
    );

    this.webEndpoint = pulumi.interpolate`http://${webInstance.publicIp}`;
    this.registerOutputs({});
  }
}
