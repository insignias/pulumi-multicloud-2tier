#!/bin/bash
set -e

STORAGE_ACCOUNT="${AZURE_STORAGE_ACCOUNT:-pulumistate$(openssl rand -hex 4)}"
CONTAINER_NAME="${AZURE_CONTAINER_NAME:-pulumi-state}"
RESOURCE_GROUP="${AZURE_RESOURCE_GROUP:-pulumi-backend-rg}"
LOCATION="${AZURE_LOCATION:-eastus}"

echo "Creating Azure Blob storage for Pulumi state"
echo "Storage Account: $STORAGE_ACCOUNT"
echo "Container: $CONTAINER_NAME"

SUBSCRIPTION_ID=$(az account show --query id -o tsv)
if [ -z "$SUBSCRIPTION_ID" ]; then
  echo "No Azure subscription is set. Run 'az login' and 'az account set ...' first."
  exit 1
fi
echo "Using subscription: $SUBSCRIPTION_ID"

az group create \
  --name $RESOURCE_GROUP \
  --location $LOCATION \
  --subscription $SUBSCRIPTION_ID || echo "Resource group already exists"

az storage account create \
  --name $STORAGE_ACCOUNT \
  --resource-group $RESOURCE_GROUP \
  --location $LOCATION \
  --sku Standard_LRS \
  --encryption-services blob \
  --https-only true \
  --min-tls-version TLS1_2 \
  --allow-blob-public-access false \
  --subscription $SUBSCRIPTION_ID || echo "Storage account already exists"

az storage container create \
  --name $CONTAINER_NAME \
  --account-name $STORAGE_ACCOUNT \
  --auth-mode login || echo "Container already exists"

USER_ID=$(az ad signed-in-user show --query id -o tsv)
echo "Granting permissions to user: $USER_ID"

az role assignment create \
  --role "Storage Blob Data Contributor" \
  --assignee $USER_ID \
  --scope "/subscriptions/$SUBSCRIPTION_ID/resourceGroups/$RESOURCE_GROUP/providers/Microsoft.Storage/storageAccounts/$STORAGE_ACCOUNT" \
  2>/dev/null || echo "Role assignment already exists"

echo "✓ Azure Blob storage configured successfully"
echo ""
echo "To use this backend, run:"
echo "  pulumi login \"azblob://$CONTAINER_NAME?storage_account=$STORAGE_ACCOUNT\""
echo ""
echo "Set environment variable for authentication:"
echo "  export AZURE_STORAGE_ACCOUNT=$STORAGE_ACCOUNT"
