import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class SmoothBotStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Resolves to the latest Amazon Linux 2023 AMI at deploy time (no synth-time API call needed)
    const amiId = new cdk.CfnParameter(this, 'AmiId', {
      type: 'AWS::SSM::Parameter::Value<AWS::EC2::Image::Id>',
      default: '/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64',
    });

    // Security group in the default VPC (VpcId omitted = default VPC)
    const sg = new ec2.CfnSecurityGroup(this, 'SG', {
      groupDescription: 'GroupMe Smooth Bot',
      groupName: 'smooth-bot-sg',
      securityGroupIngress: [
        { ipProtocol: 'tcp', fromPort: 22,   toPort: 22,   cidrIp: '0.0.0.0/0', description: 'SSH' },
        { ipProtocol: 'tcp', fromPort: 5669, toPort: 5669, cidrIp: '0.0.0.0/0', description: 'GroupMe webhook' },
      ],
    });

    // IAM role lets the bot call Bedrock without hardcoded AWS credentials
    const role = new iam.Role(this, 'Role', {
      assumedBy: new iam.ServicePrincipal('ec2.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonBedrockFullAccess'),
      ],
    });
    const instanceProfile = new iam.CfnInstanceProfile(this, 'InstanceProfile', {
      roles: [role.roleName],
    });

    const keyPair = new ec2.KeyPair(this, 'KeyPair', {
      keyPairName: 'smooth-bot-key',
      type: ec2.KeyPairType.RSA,
      format: ec2.KeyPairFormat.PEM,
    });

    const userDataScript = [
      '#!/bin/bash',
      'curl -fsSL https://rpm.nodesource.com/setup_22.x | bash -',
      'dnf install -y nodejs',
      'npm install -g pm2',
      'mkdir -p /home/ec2-user/smooth-bot',
      'chown -R ec2-user:ec2-user /home/ec2-user/smooth-bot',
      'env PATH=$PATH:/usr/bin pm2 startup systemd -u ec2-user --hp /home/ec2-user',
    ].join('\n');

    const instance = new ec2.CfnInstance(this, 'Instance', {
      instanceType: 't3.micro',
      imageId: amiId.valueAsString,
      securityGroupIds: [sg.ref],
      iamInstanceProfile: instanceProfile.ref,
      keyName: keyPair.keyPairName,
      userData: cdk.Fn.base64(userDataScript),
    });

    // Elastic IP so the GroupMe webhook URL never changes after a reboot
    const eip = new ec2.CfnEIP(this, 'EIP');
    new ec2.CfnEIPAssociation(this, 'EIPAssoc', {
      instanceId: instance.ref,
      allocationId: eip.attrAllocationId,
    });

    new cdk.CfnOutput(this, 'PublicIP', {
      value: eip.ref,
      description: 'Elastic IP — use this as your GroupMe webhook URL base',
    });
    new cdk.CfnOutput(this, 'PrivateKeyParam', {
      value: keyPair.privateKey.parameterName,
      description: 'SSM parameter holding the SSH private key',
    });
  }
}
