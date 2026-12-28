@Library('nabster-ci') _

def builtDockerShaTags = []

pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(
            artifactDaysToKeepStr: '7',
            artifactNumToKeepStr: '10'
        ))
    }

    stages {
        stage('Notify start') {
            steps {
                notifyTelegram('started')
                sh 'rm -rf .security-reports'
            }
        }

        stage('Node CI') {
            agent {
                docker {
                    image 'node:26'
                    reuseNode true
                }
            }

            stages {
                stage('Install') {
                    steps {
                        npmCi()
                        npmCi(workingDir: 'api', useGithubPackages: false)
                    }
                }

                stage('Check') {
                    steps {
                        sh 'npm run check'
                    }
                }

                stage('Unit tests') {
                    steps {
                        sh 'npm test'
                    }
                }

                stage('Build') {
                    steps {
                        sh 'npm run build'
                    }
                }
            }
        }

        stage('End-to-end tests') {
            steps {
                runPlaywrightE2e(
                    env: [
                        LOCAL_STORAGE_DIR: '/tmp/lazarus-e2e-storage',
                    ],
                    command: '''JWT_SECRET="$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')" npm run test:e2e'''
                )
            }
        }

        stage('Docker build & push') {
            steps {
                script {
                    def apiImage = dockerBuildAndPush(
                        imageName: 'lazarus-exchange-api',
                        repoName: 'lazarus-exchange',
                        context: '.',
                        dockerfile: 'api/Dockerfile',
                        useGithubPackages: false,
                        cleanupLocalShaTag: false
                    )
                    if (apiImage?.shaTag) {
                        builtDockerShaTags.add(apiImage.shaTag.toString().trim())
                    }
                    def uiImage = dockerBuildAndPush(
                        imageName: 'lazarus-exchange-ui',
                        repoName: 'lazarus-exchange',
                        context: '.',
                        dockerfile: 'ui/Dockerfile',
                        useGithubPackages: false,
                        cleanupLocalShaTag: false
                    )
                    if (uiImage?.shaTag) {
                        builtDockerShaTags.add(uiImage.shaTag.toString().trim())
                    }
                }
            }
        }

        stage('Security scan') {
            steps {
                script {
                    securityScan(
                        trivyImages: builtDockerShaTags
                    )
                }
            }
        }
    }

    post {
        always {
            script {
                for (def tag in builtDockerShaTags) {
                    withEnv(["NABSTER_DOCKER_CLEANUP_TAG=${tag}"]) {
                        sh 'docker rmi "${NABSTER_DOCKER_CLEANUP_TAG}" >/dev/null 2>&1 || true'
                    }
                }
            }
        }

        success {
            notifyTelegram('success')
        }

        failure {
            notifyTelegram('failed')
        }
    }
}
