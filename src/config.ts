import * as pulumi from "@pulumi/pulumi";

export interface AwsConfig {
  env: string;
  cloudProvider: "aws";
  awsRegion: string;
  cidrBlock: string;
  webSubnetCidr: string;
  appSubnetCidr: string;
  instanceType: string;
  allowedSshCidr?: string;
}

export interface AzureConfig {
  env: string;
  cloudProvider: "azure";
  azureLocation: string;
  vnetCidr: string;
  webSubnetCidr: string;
  appSubnetCidr: string;
  vmSize: string;
  allowedSshCidr?: string;
}

export type AppConfig = AwsConfig | AzureConfig;

export function loadConfig(): AppConfig {
  const config = new pulumi.Config("app");
  const cloudProvider = config.require("cloudProvider");

  if (cloudProvider === "aws") {
    return {
      env: config.require("env"),
      cloudProvider: "aws",
      awsRegion: config.require("awsRegion"),
      cidrBlock: config.require("cidrBlock"),
      webSubnetCidr: config.require("webSubnetCidr"),
      appSubnetCidr: config.require("appSubnetCidr"),
      instanceType: config.require("instanceType"),
      allowedSshCidr: config.get("allowedSshCidr"),
    };
  } else if (cloudProvider === "azure") {
    return {
      env: config.require("env"),
      cloudProvider: "azure",
      azureLocation: config.require("azureLocation"),
      vnetCidr: config.require("vnetCidr"),
      webSubnetCidr: config.require("webSubnetCidr"),
      appSubnetCidr: config.require("appSubnetCidr"),
      vmSize: config.require("vmSize"),
      allowedSshCidr: config.get("allowedSshCidr"),
    };
  }

  throw new Error(`Unsupported cloud provider: ${cloudProvider}`);
}
