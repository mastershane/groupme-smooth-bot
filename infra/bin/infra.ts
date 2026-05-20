#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { SmoothBotStack } from '../lib/smooth-bot-stack';

const app = new cdk.App();
new SmoothBotStack(app, 'SmoothBotStack', {
  synthesizer: new cdk.CliCredentialsStackSynthesizer(),
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
});
