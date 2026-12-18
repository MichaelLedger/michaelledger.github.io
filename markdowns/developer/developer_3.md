## iOS 代码重构 · 改善既有代码的设计

*MT.X · December 17, 2018*

Suppose a product screen opens from a list, a push notification and a Home Screen quick action. A change to the product initializer now touches three callers. Can we change that design without changing what happens when someone opens a product?

[重构概述](#重构概述) · [代码的坏味道](#代码的坏味道) · [组件化架构](#组件化架构) · [构筑测试体系](#构筑测试体系) · [Q&A](#q-a)

## 重构概述

> 重构是严谨、有序地对完成的代码进行整理从而减少出错的一种方法。

The constraint is **observable behavior**. For the product screen, that includes which item opens, what the user sees if it is missing, and where Back takes them. Capture those outcomes before moving the code.

### 两顶帽子

| Mode | Change | Check |
| --- | --- | --- |
| 重构 · Refactor | Move existing behavior behind a clearer interface. | The same tests still pass. |
| 添加新功能 · Add a feature | Specify a new outcome and implement it. | A new test fails first, then passes. |

Switch hats as often as necessary. Keep each step small enough that a failure points to one change. If a new feature is hard to add, first make room for it in the existing design.

### 为何重构？何时应该重构？

- **改进程序设计** · Code written under time pressure often hides the original boundaries. Regroup operations that change for the same reason.
- **提高程序的可读性** · A name such as `showProduct` tells the caller what will happen. The route can own the details of controller construction.
- **协助找出程序错误** · A review or bug fix gives you a second look at old assumptions. Reproduce a defect with a test before correcting it.
- **提高编程速度** · Notice how many files the next feature touches. If the same edit keeps spreading across the project, look for the missing boundary.
- **提高设计和编码水平** · Compare the old and new call sites during review. Ask which decisions a new teammate still has to understand.

**何时不该重构？** If the application cannot run reliably, first establish a reproducible baseline. Near a release, defer broad restructuring that you cannot verify. If a rewrite is under consideration, identify which behavior must survive before replacing the implementation.

### 间接层、设计与性能

An extra layer earns its place when it shares logic, separates intent from implementation, isolates change or encapsulates a decision. A pass-through object that repeats every method of another object adds another file to read.

Start with the simplest design that supports the current use case. Add a pattern when a real variation appears. Measure performance before and after a change. Extracting a function can make an expensive operation easier to find, but the extraction alone says nothing about runtime cost.

## 代码的坏味道

A code smell is a reason to investigate. The following checklist pairs the 22 signs from the original slides with a question to ask in review.

| Signal | Review question |
| --- | --- |
| 重复的代码 · Duplicated Code | Would a correction to one copy also apply to the others? |
| 过长的函数 · Long Method | Which block could be named after a single decision? |
| 过大的类 · Large Class | Which fields and methods form an independent responsibility? |
| 过长的参数列 · Long Parameter List | Which arguments always travel together? |
| 发散式变化 · Divergent Change | Why do unrelated requests keep changing this one class? |
| 霰弹式修改 · Shotgun Surgery | Why does one request change so many classes? |
| 依恋情结 · Feature Envy | Does this method use another object's data more than its own? |
| 数据泥团 · Data Clumps | Does the same group of values recur across several interfaces? |
| 基本类型偏执 · Primitive Obsession | Would a domain type prevent invalid combinations of strings or numbers? |
| Switch 语句 · Switch Statements | Does every new case require editing several switches? |
| 平行继承体系 · Parallel Inheritance Hierarchies | Does adding a subclass force a matching subclass elsewhere? |
| 冗余类 · Lazy Class | What responsibility would disappear if this class were inlined? |
| 夸夸其谈未来性 · Speculative Generality | Which current caller needs this extension point? |
| 令人迷惑的暂时字段 · Temporary Field | When is this property meaningful? |
| 过度耦合的消息链 · Message Chains | How much of a collaborator's internal structure must the caller know? |
| 中间人 · Middle Man | Does this layer make a decision or just forward calls? |
| 狎昵关系 · Inappropriate Intimacy | Which private details are two classes sharing? |
| 异曲同工的类 · Alternative Classes with Different Interfaces | Could equivalent operations share names and signatures? |
| 不完美的类库 · Incomplete Library Class | Could an adapter contain the missing behavior in one place? |
| 纯粹的数据类 · Data Class | Which rules belong with the data they validate? |
| 被拒绝的遗赠 · Refused Bequest | Does the subtype actually support its inherited contract? |
| 过多的注释 · Comments | Could a name explain the mechanics and leave the comment to explain why? |

## 组件化架构

> 组件是由一个或多个类构成，能完整描述一个业务场景，并能被其他业务场景复用的功能单位。

The slides distinguish a feature with UI, a business module without UI, and a general utility with no knowledge of a specific business scenario. A useful boundary lets a team develop, test and diagnose one part without rebuilding the whole application.

### MVVM 和组件化后页面跳转的解耦

Moving screen state into a view model still leaves the question of who creates the next screen. If each caller imports the destination, the list, notification handler and quick action all need to know how to build it.

Before extraction, each entry point repeats the same operation.

```swift
let detail = ProductViewController(productID: productID)
navigationController.pushViewController(detail, animated: true)
```

After extraction, a caller passes a product ID. A single implementation owns the existing push behavior.

```swift
protocol ProductRouting {
    func showProduct(id: String)
}

final class ProductRouter: ProductRouting {
    private let navigation: UINavigationController

    init(navigation: UINavigationController) {
        self.navigation = navigation
    }

    func showProduct(id: String) {
        let detail = ProductViewController(productID: id)
        navigation.pushViewController(detail, animated: true)
    }
}
```

The list now calls `router.showProduct(id: productID)`. The other entry points can use the same route when they need the same presentation. A caller that previously presented a modal must keep its modal behavior.

### 传统的 Mediator 模式

A central mediator removes direct dependencies between controllers, but a mediator that imports every controller still changes whenever a destination changes. Compare where the dependency lives.

| Design | Caller knows | Who knows the destination? |
| --- | --- | --- |
| Direct navigation | Concrete controller and initializer | Every entry point |
| Central mediator | Mediator API | The mediator |
| Protocol boundary | Operation and input type | The implementation supplied at assembly time |

The same issue applies to calls between components. A login flow can return a result to its caller without importing the user, timer and map components that consume that result.

### 组件化解决方案

These are the approaches discussed in the 2018 presentation. Their trade-offs describe the designs compared at that time.

| Approach | How it resolves a request | Trade-off |
| --- | --- | --- |
| [JLRoutes](https://github.com/joeldev/JLRoutes) | Matches a URL pattern and invokes a block with parsed parameters. | Flexible schemes and callbacks require consistent matching and parameter handling. |
| [Routable](https://github.com/clayallsopp/routable-ios) | Maps an in-app path and passes additional values in a dictionary. | String paths and dictionary keys are checked at runtime. Eager registration adds startup work. |
| [HHRouter](https://github.com/lightory/HHRouter) | Maps a URL to a view controller. | The mapping makes navigation easy to trace but couples the route to a UI type. |
| [MGJRouter](https://github.com/meili/MGJRouter) | Registers blocks by URL pattern, with user info, completion and fallback handling. | Shared route names and retained blocks need ownership rules. |
| MGJRouter 的 Protocol 方案 | A module manager maps a shared protocol to a service class. | The contract makes parameter types explicit. The registry and shared protocols still need maintenance. |
| CTMediator | Resolves a target and action through the Objective-C runtime. Categories expose calls to clients. | An existing feature can migrate one entry point at a time. A misspelled target or action may only fail at runtime. |

**Reading a route.** In `shop://catalog/products/42?source=push#reviews`, the scheme is `shop`, the host is `catalog`, and the path identifies product 42. The query records the entry point. The fragment selects the reviews section.

**Protocol registration.** The slides replace a URL-to-block table with a protocol-to-class table. Service providers declare operations in a shared protocol. Each caller depends on that contract. Keep the contracts small enough that changing one feature does not force unrelated features to adopt new methods.

**Target and action.** A category can translate a call into the name of a target, an action and a dictionary of parameters. This keeps naming conventions in one place and avoids passing an entire feature-specific model across the boundary. Test missing targets and invalid parameters explicitly.

### 组件的粒度

> 不是所有的业务模块都适合抽象成组件。

In a small team, splitting each tab into a separate package can cost more than it saves. A home screen used by just one product may be a poor candidate. A shared sign-in flow with clear inputs and outputs is easier to justify. Check the dependency graph before extracting a package. Two components that require incompatible versions of the same dependency can prevent the application from building.

### 集成组件的方式

| Delivery | Benefit | Maintenance cost |
| --- | --- | --- |
| Private source repository with CocoaPods | Teams can inspect, debug and reuse the implementation. | Access control, version constraints, source conflicts and compilation time. |
| Prebuilt framework | Consumers can reuse compiled code without compiling the implementation on every build. | Debug symbols, packaging, resources and platform compatibility must be managed separately. |

For a framework, verify that images, asset catalogs, XIBs, storyboards and property lists load from the intended bundle. Check dependencies in both the framework and the app. A binary package alone does not resolve conflicting versions.

### Aggregate 脚本示例

The 2018 example built separate Release frameworks for device and simulator, copied the device bundle, then combined the binaries with `lipo`. This transcription keeps that historical workflow and uses a fresh output directory instead of deleting the project's build directory.

```sh
set -eu
FMK_NAME="SDKName"
WORK="$(mktemp -d)"
DEVICE="$WORK/Release-iphoneos/$FMK_NAME.framework"
SIMULATOR="$WORK/Release-iphonesimulator/$FMK_NAME.framework"
OUTPUT="$WORK/Products/$FMK_NAME.framework"

for SDK in iphoneos iphonesimulator
do
    xcodebuild -configuration Release -target "$FMK_NAME" \
        -sdk "$SDK" SYMROOT="$WORK" build
done

mkdir -p "$WORK/Products"
cp -R "$DEVICE" "$OUTPUT"
lipo -create "$DEVICE/$FMK_NAME" "$SIMULATOR/$FMK_NAME" \
    -output "$OUTPUT/$FMK_NAME"
open "$WORK/Products"
```

**Historical limitation.** This assumes distinct CPU architectures. If both inputs include `arm64`, the two platform variants cannot share one `arm64` slot in a fat binary. Keep device and simulator builds separate in an XCFramework.

## 构筑测试体系

- **自我测试** · Exercise the behavior exposed by each class. For the route example, check the selected product ID and presentation style.
- **单元测试** · Collect the checks into a suite. A failing test should narrow the search to a small piece of code.
- **测试优先** · Start with the behavior most likely to break or most costly to lose. Reproduce a reported bug before changing the implementation.
- **二八定律** · The slides use the 80/20 rule to describe diminishing returns. Treat it as a prioritization heuristic. It cannot predict a project's defect rate.

For the example above, use a test double to record route requests. At the integration level, verify that opening product 42 from the list, a push notification and a quick action reaches the correct screen exactly once. Check cancellation and Back as well as successful navigation.

## Q&A

**When is the refactoring finished?** When the original behavior still passes its checks and the next change is easier to make. In this example, changing the detail initializer now requires one edit.

**What if the abstraction gets in the way?** Remove it if it has no useful responsibility. The decision to introduce a layer should be as reversible as the decision to remove one.

The presentation closes with Martin Fowler's *Refactoring: Improving the Design of Existing Code* and the idea of making small improvements part of everyday work.
