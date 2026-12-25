#!/bin/bash
./gradlew build
cp ../build/libs/accountcontrol.jar accountcontrol
docker build -t gitlab.balsen.loc:4901/balsen/accountcontrol/accountcontrol:2 accountcontrol
docker push gitlab.balsen.loc:4901/balsen/accountcontrol/accountcontrol:2
k9s
