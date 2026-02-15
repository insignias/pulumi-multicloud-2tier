import * as pulumi from "@pulumi/pulumi";
import { loadConfig } from "./config";
import { AwsStack } from "./aws";
import { AzureStack } from "./azure";

const config = loadConfig();

let webEndpoint: pulumi.Output<string>;
let webSubnetCidr: pulumi.Output<string>;
let appSubnetCidr: pulumi.Output<string>;
let sshPrivateKey: pulumi.Output<string> | undefined;

if (config.cloudProvider === "aws") {
  const stack = new AwsStack("awsStack", config);
  webEndpoint = stack.webEndpoint;
  webSubnetCidr = stack.webSubnetCidr;
  appSubnetCidr = stack.appSubnetCidr;
} else if (config.cloudProvider === "azure") {
  const stack = new AzureStack("azureStack", config);
  webEndpoint = stack.webEndpoint;
  webSubnetCidr = stack.webSubnetCidr;
  appSubnetCidr = stack.appSubnetCidr;
  sshPrivateKey = stack.sshPrivateKey;
}

export { webEndpoint, webSubnetCidr, appSubnetCidr, sshPrivateKey };
