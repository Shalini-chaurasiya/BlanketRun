import "dotenv/config";

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const config = {
    region: process.env.AWS_REGION || "ap-south-1"
};

// Local DynamoDB configuration
if (process.env.DYNAMODB_ENDPOINT) {
    config.endpoint = process.env.DYNAMODB_ENDPOINT;

    config.credentials = {
        accessKeyId: "local",
        secretAccessKey: "local"
    };
}

const client = new DynamoDBClient(config);

const docClient = DynamoDBDocumentClient.from(client, {
    marshallOptions: {
        removeUndefinedValues: true
    }
});

export { client };

export default docClient;