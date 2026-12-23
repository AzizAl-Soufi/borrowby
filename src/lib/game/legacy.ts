// XP of the lessons as they were before difficulty scores. Old saves keep these amounts.
const TABLE = `ch01 cargo:10 let-mut:20 shadowing:20 scalars:10 println:20
ch02 functions:20 if:10 loops:25 tuples-arrays:10 fizzbuzz:40
ch03 stack-heap:10 moves:20 copy-clone:10 ownership-functions:20 drop:10 task-queue:30
ch04 shared-refs:20 mutable-refs:10 dangling:10 string-str:20 slices:25 task-domain:30
ch05 structs:20 methods:25 constructors:10 derives:10 task-cart:40
ch06 enums:20 exhaustive:10 option:20 if-let:10 guards:25 task-machine:40
ch07 panic-result:10 question-mark:25 custom-error:25 from-box:10 task-config:40
ch08 vec:20 hashmap:25 closures:10 adapters:10 collect:25 task-words:40
ch09 generics:25 traits:25 bounds:10 defaults:25 dyn:10 task-notify:40
ch10 why-lifetimes:10 fn-lifetimes:25 struct-lifetimes:25 box:10 rc-refcell:10 task-log:40
ch11 modules:25 tests:10 threads:10 channels:25 task-parallel:40
ch12 kv-parse:40 kv-store:40 kv-execute:40 kv-run:60
ch13 associated-types:20 operators:40 closure-traits:40 extension-traits:40 typestate:20 task-builder:60
ch14 deref:20 cow:40 interior:40 weak:20 take-replace:40 task-arena:60
ch15 macro-rules:40 repetition:40 hygiene:20 procedural:20 task-commands:60
ch16 what-unsafe:20 raw-pointers:40 safe-abstraction:45 send-sync-ffi:20 task-stack:60
ch17 lazy-futures:20 state-machine:20 poll-waker:45 block-on:45 pin-join:45 task-join-all:60
ch18 scoped-threads:40 atomics:45 rwlock-condvar:45 deadlocks:20 task-pool:60
ch19 measuring:20 allocations:45 const-generics:45 api-design:20 task-config:60
ch20 parser:70 expiry:70 shards:70 append-log:70 server:80`;

export const LEGACY_XP: Record<string, number> = {};
for (const row of TABLE.split('\n')) {
  const [chapter, ...lessons] = row.split(' ');
  for (const lesson of lessons) {
    const [id, xp] = lesson.split(':');
    LEGACY_XP[`${chapter}/${id}`] = Number(xp);
  }
}
