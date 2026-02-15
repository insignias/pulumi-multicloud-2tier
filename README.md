# Pulumi Multicloud 2-Tier Architecture

Production-style multicloud IaC project using Pulumi + TypeScript.

## Setup

```bash
npm install
```

## Prerequisites

### AWS Credentials

```bash
export AWS_ACCESS_KEY_ID="your-access-key"
export AWS_SECRET_ACCESS_KEY="your-secret-key"
export AWS_REGION="us-east-1"
```

Or use AWS CLI:
```bash
aws configure
```

### Azure Credentials

```bash
az login
az account set --subscription "your-subscription-id"
```

## Backend Configuration

### AWS S3 Backend

```bash
./scripts/setup-s3-backend.sh
pulumi login s3://pulumi-state-<account-id>
```

### Azure Blob Storage Backend

```bash
./scripts/setup-azure-backend.sh
pulumi login azblob://pulumi-state?storage_account=<storage-account>
```

## AWS Deployment

1. Copy example config:
```bash
cp Pulumi.aws-dev.yaml.example Pulumi.aws-dev.yaml
```

2. Get your public IP:
```bash
curl ifconfig.me
```

3. Update `Pulumi.aws-dev.yaml` with your IP:
```yaml
app:allowedSshCidr: YOUR_IP/32  # e.g., 203.0.113.45/32
```

4. Deploy:
```bash
pulumi stack init aws-dev
pulumi up
```

5. Access via SSM Session Manager (no SSH key needed):
```bash
aws ssm start-session --target <instance-id>
```

6. Cleanup:
```bash
pulumi destroy
```

## Azure Deployment

1. Copy example config:
```bash
cp Pulumi.azure-dev.yaml.example Pulumi.azure-dev.yaml
```

2. Get your public IP:
```bash
curl ifconfig.me
```

3. Update `Pulumi.azure-dev.yaml` with your IP:
```yaml
app:allowedSshCidr: YOUR_IP/32  # e.g., 203.0.113.45/32
```

4. Deploy:
```bash
pulumi stack init azure-dev
pulumi up
```

5. Access via SSH:
```bash
export PULUMI_CONFIG_PASSPHRASE=""  # Or your passphrase if set
pulumi stack output --show-secrets sshPrivateKey > /tmp/azure-key.pem
chmod 600 /tmp/azure-key.pem
ssh -i /tmp/azure-key.pem azureuser@$(pulumi stack output webEndpoint | sed 's/http:\/\///')
```

6. Cleanup:
```bash
pulumi destroy
```

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed architecture diagrams and component descriptions.

**Summary:**
- **Web Tier**: Public subnet with HTTP/HTTPS access
- **App Tier**: Private subnet with access only from web tier
- **Cloud-specific**: VPC/VNet, subnets, security groups/NSGs, EC2/VM instances

## Outputs

- `webEndpoint`: Public URL of the web tier
- `webSubnetCidr`: Web subnet CIDR block
- `appSubnetCidr`: App subnet CIDR block
- `sshPrivateKey`: (Azure only) SSH private key for VM access

## Security

- **SSH Access**: Restricted to IP specified in `allowedSshCidr` config parameter
- **AWS**: Uses SSM Session Manager (no SSH keys), IMDSv2 enabled
- **Azure**: Uses TLS-generated SSH keys stored in Pulumi state, AAD SSH login extension enabled
- **Network**: Web tier allows HTTP/HTTPS from internet, app tier only accessible from web tier
