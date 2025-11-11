pipeline {
  agent any

  environment {
    // ECR values will be filled in Jenkins credentials/parameters
    AWS_ACCOUNT_ID = "${AWS_ACCOUNT_ID}"   // set as Jenkins env or credentials
    AWS_REGION = "us-east-1"
    ECR_REPO = "sample-node-ci-cd"
    IMAGE_TAG = "${env.BUILD_NUMBER}"
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install & Test') {
      steps {
        sh 'npm ci'
        sh 'npm test'
      }
    }

    stage('Build Docker Image') {
      steps {
        script {
          sh "docker build -t ${ECR_REPO}:${IMAGE_TAG} ."
        }
      }
    }

    stage('Login to ECR & Push image') {
      steps {
        script {
          // Use AWS CLI (configured on Jenkins node with credentials) to login.
          sh '''
            aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com
            docker tag ${ECR_REPO}:${IMAGE_TAG} ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPO}:${IMAGE_TAG}
            docker push ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPO}:${IMAGE_TAG}
          '''
        }
      }
    }

    stage('Update ECS service') {
      steps {
        script {
          // create a new task definition revision (or update service to new image). This uses AWS CLI.
          sh '''
            # Fetch current task def family name (replace with your family)
            TASK_DEF_JSON=$(aws ecs describe-task-definition --task-definition ${ECR_REPO} --region ${AWS_REGION})
            FAMILY=$(echo $TASK_DEF_JSON | jq -r '.taskDefinition.family')
            # Create a new task-def JSON with updated image
            NEW_TD=$(echo $TASK_DEF_JSON | jq --arg IMG "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPO}:${IMAGE_TAG}" '.taskDefinition | {family: .family, networkMode: .networkMode, containerDefinitions: .containerDefinitions, requiresCompatibilities: .requiresCompatibilities, cpu: .cpu, memory: .memory, executionRoleArn: .executionRoleArn, taskRoleArn: .taskRoleArn}' | jq '.containerDefinitions[0].image = $IMG | .')
            echo "$NEW_TD" > new-task-def.json
            # Register new revision
            aws ecs register-task-definition --region ${AWS_REGION} --cli-input-json file://new-task-def.json
            # Update service to use new task definition (replace cluster & service names in Jenkins env or use parameters)
            aws ecs update-service --cluster my-ecs-cluster --service my-ecs-service --force-new-deployment --region ${AWS_REGION}
          '''
        }
      }
    }
  }

  post {
    success {
      mail to: 'you@example.com',
           subject: "Build ${env.BUILD_NUMBER} succeeded",
           body: "Build ${env.BUILD_NUMBER} was successful. Image: ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPO}:${IMAGE_TAG}"
    }
    failure {
      mail to: 'you@example.com',
           subject: "Build ${env.BUILD_NUMBER} failed",
           body: "Build ${env.BUILD_NUMBER} failed. Check Jenkins for details."
    }
  }
}
