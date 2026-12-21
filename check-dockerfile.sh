#!/bin/sh
USER_GID=$(id -g)
USER_UID=$(id -u)
TESTS_DIR=$(readlink -f tests)

die() {

    echo "${@}">&2
    exit 1
}

docker buildx build --platform linux/amd64 -t dashlive:test --load . || docker build --tag=dashlive:test --target=base . || die "Failed to build test Docker image"

docker run --interactive --tty \
       --mount "type=bind,source=${TESTS_DIR},destination=/home/dash/dash-live/tests" \
       -e USER_GID=${USER_GID} -e USER_UID=${USER_UID} \
       --entrypoint /home/dash/dash-live/runtests.sh dashlive:test
            
