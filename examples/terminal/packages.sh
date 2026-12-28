set -eu
work=$(mktemp -d)
cd "$work"
curl -fsSL https://codeload.github.com/moi-language/mpkg/tar.gz/3d96b0e80feb9a8cac28461c841e298c9d5755c2 -o client.tar.gz
mkdir client
tar xzf client.tar.gz --strip-components=1 -C client
(cd client && moil build Main.moi -o ../mpkg.mlbc)
localPkg() { moil "$work/mpkg.mlbc" run "$@"; }
export MOIL_REGISTRY="$PWD/registry"
mkdir registry publisher consumer
# 70
cd publisher
cat > Parcel.moi <<'MOI'
package demo.math

public class Parcel {
    public constructor() {}

    public method grams(quantity: int, unitGrams: int): int {
        return quantity * unitGrams
    }
}
MOI
localPkg publish demo.math 1.2.0 Parcel.moi
localPkg publish demo.math 1.10.0 Parcel.moi
localPkg publish demo.math 2.0.0 Parcel.moi
localPkg search math
# 71
cd ../consumer
localPkg init example
localPkg add demo.math '^1.2.0'
cat mod.lock
# 72
cat > Main.moi <<'MOI'
package example
import demo.math.Parcel
import moilang.library.io.Console

func main(): int {
    let weight = Parcel().grams(6, 125)
    Console.printline("parcel: ${weight} g")
    return 0
}
MOI
localPkg fetch --locked --offline
moil run Main.moi
# 73
localPkg metadata --format-version 1
# 74
localPkg withdraw demo.math 1.10.0
localPkg search math
localPkg fetch --locked --offline
moil run Main.moi
