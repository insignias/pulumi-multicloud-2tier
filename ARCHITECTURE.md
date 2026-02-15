# Architecture Diagrams

## AWS 2-Tier Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                              Internet                               │
└────────────────────────────────┬────────────────────────────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │   Internet Gateway      │
                    └────────────┬────────────┘
                                 │
┌────────────────────────────────┼────────────────────────────────────┐
│                         VPC (10.0.0.0/16)                           │
│                                │                                    │
│  ┌─────────────────────────────▼──────────────────────────────┐     │
│  │         Web Tier Subnet (10.0.1.0/24)                      │     │
│  │                                                            │     │
│  │  ┌──────────────────────────────────────────────────────┐  │     │
│  │  │  Web Security Group                                  │  │     │
│  │  │  - Inbound: HTTP/HTTPS from 0.0.0.0/0                │  │     │
│  │  │  - Inbound: SSH from YOUR_IP/32                      │  │     │
│  │  │  - Outbound: All                                     │  │     │
│  │  │                                                      │  │     │
│  │  │  ┌────────────────────────────────────────────────┐  │  │     │
│  │  │  │  EC2 Instance (t3.micro)                       │  │  │     │
│  │  │  │  - Amazon Linux 2                              │  │  │     │
│  │  │  │  - Nginx web server                            │  │  │     │
│  │  │  │  - IMDSv2 enabled                              │  │  │     │
│  │  │  │  - IAM role with SSM policy                    │  │  │     │
│  │  │  └────────────────────────────────────────────────┘  │  │     │
│  │  └──────────────────────────────────────────────────────┘  │     │
│  └─────────────────────────────┬──────────────────────────────┘     │
│                                │                                    │
│  ┌─────────────────────────────▼──────────────────────────────┐     │
│  │         App Tier Subnet (10.0.2.0/24)                      │     │
│  │                                                            │     │
│  │  ┌──────────────────────────────────────────────────────┐  │     │
│  │  │  App Security Group                                  │  │     │
│  │  │  - Inbound: HTTP from Web SG only                    │  │     │
│  │  │  - Outbound: All                                     │  │     │
│  │  └──────────────────────────────────────────────────────┘  │     │
│  └────────────────────────────────────────────────────────────┘     │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘

                    ┌────────────────────────┐
                    │  SSM Session Manager   │
                    │  (Console Access)      │
                    └────────────────────────┘
```

### Key Components

- **VPC**: 10.0.0.0/16 CIDR block
- **Internet Gateway**: Provides internet access
- **Web Tier**: Public subnet (10.0.1.0/24) with EC2 instance running Nginx
- **App Tier**: Private subnet (10.0.2.0/24) accessible only from web tier
- **Security**: SSH restricted to your IP, SSM Session Manager for console access
- **IAM**: Instance role with SSM permissions for secure access

---

## Azure 2-Tier Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                              Internet                               │
└────────────────────────────────┬────────────────────────────────────┘
                                 │
┌────────────────────────────────┼───────────────────────────────────┐
│                      VNet (10.10.0.0/16)                           │
│                                │                                   │
│  ┌─────────────────────────────▼──────────────────────────────┐    │
│  │         Web Tier Subnet (10.10.1.0/24)                     │    │
│  │                                                            │    │
│  │  ┌──────────────────────────────────────────────────────┐  │    │
│  │  │  Web NSG                                             │  │    │
│  │  │  - Priority 100: SSH from YOUR_IP/32                 │  │    │
│  │  │  - Priority 110: HTTP from 0.0.0.0/0                 │  │    │
│  │  │  - Priority 120: HTTPS from 0.0.0.0/0                │  │    │
│  │  │                                                      │  │    │
│  │  │  ┌────────────────────────────────────────────────┐  │  │    │
│  │  │  │  Public IP Address                             │  │  │    │
│  │  │  │  (Static)                                      │  │  │    │
│  │  │  └────────────────┬───────────────────────────────┘  │  │    │
│  │  │                   │                                  │  │    │
│  │  │  ┌────────────────▼───────────────────────────────┐  │  │    │
│  │  │  │  Network Interface                             │  │  │    │
│  │  │  └────────────────┬───────────────────────────────┘  │  │    │
│  │  │                   │                                  │  │    │
│  │  │  ┌────────────────▼───────────────────────────────┐  │  │    │
│  │  │  │  Virtual Machine (Standard_B2ps_v2)            │  │  │    │
│  │  │  │  - Ubuntu 22.04 LTS ARM64                      │  │  │    │
│  │  │  │  - Nginx web server                            │  │  │    │
│  │  │  │  - SSH key authentication                      │  │  │    │
│  │  │  │  - AAD SSH login extension                     │  │  │    │
│  │  │  │  - System-assigned managed identity            │  │  │    │
│  │  │  └────────────────────────────────────────────────┘  │  │    │
│  │  └──────────────────────────────────────────────────────┘  │    │
│  └─────────────────────────────┬──────────────────────────────┘    │
│                                │                                   │
│  ┌─────────────────────────────▼──────────────────────────────┐    │
│  │         App Tier Subnet (10.10.2.0/24)                     │    │
│  │                                                            │    │
│  │  ┌──────────────────────────────────────────────────────┐  │    │
│  │  │  App NSG                                             │  │    │
│  │  │  - Priority 100: HTTP from Web Subnet only           │  │    │
│  │  └──────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘

                    ┌────────────────────────┐
                    │  SSH Key (TLS)         │
                    │  (Stored in Pulumi)    │
                    └────────────────────────┘
```

### Key Components

- **VNet**: 10.10.0.0/16 CIDR block
- **Web Tier**: Subnet (10.10.1.0/24) with VM running Nginx
- **App Tier**: Subnet (10.10.2.0/24) accessible only from web subnet
- **Public IP**: Static IP address for external access
- **Security**: SSH restricted to your IP via NSG priority rules
- **Authentication**: TLS-generated SSH keys stored in Pulumi state
- **Identity**: System-assigned managed identity for Azure AD integration

---

## Comparison

| Feature | AWS | Azure |
|---------|-----|-------|
| **Network** | VPC | VNet |
| **Subnet** | Public/Private Subnets | Subnets with NSGs |
| **Security** | Security Groups | Network Security Groups (NSGs) |
| **Compute** | EC2 (t3.micro) | VM (Standard_B2ps_v2 ARM64) |
| **OS** | Amazon Linux 2 | Ubuntu 22.04 LTS ARM64 |
| **Access** | SSM Session Manager | SSH with TLS keys |
| **Identity** | IAM Role | Managed Identity |
| **Priority** | N/A (all rules evaluated) | Required (100-4096) |
| **Stateful** | Yes | Yes |

---

## Security Best Practices Implemented

### Both Platforms
- ✅ SSH access restricted to specific IP address
- ✅ Web tier allows HTTP/HTTPS from internet
- ✅ App tier only accessible from web tier
- ✅ No hardcoded credentials
- ✅ Infrastructure as Code with version control

### AWS Specific
- ✅ SSM Session Manager for console access (no SSH keys needed)
- ✅ IMDSv2 enabled for enhanced metadata security
- ✅ IAM roles for service authentication

### Azure Specific
- ✅ TLS-generated SSH keys stored securely in Pulumi state
- ✅ System-assigned managed identity
- ✅ AAD SSH login extension for Azure AD integration
- ✅ NSG priority-based rule evaluation
