import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'cli', title: 'Build a parcel tracking CLI', summary: 'A command-line tool that keeps parcels in a JSON file, built with the crates used at work.',
lessons: [

{ id: 'to-json', bin: 'cli_01_to_json', title: 'Turn a parcel into JSON', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`Mara wants to look up parcels from a terminal at the depot. In this project you build that tool: it adds, scans, lists and shows parcels, and keeps them in a file.

The file is the first decision. Earlier you wrote lines of text and split them by hand. This time other programs will read the file too, so use JSON. The **serde** crate describes how a type becomes data, and **serde_json** writes that data as JSON.

~~~rust
use serde::Serialize;

#[derive(Serialize)]
struct Courier {
    id: u32,
    name: String,
}

fn main() {
    let noor = Courier { id: 7, name: String::from("Noor") };
    println!("{}", serde_json::to_string(&noor).unwrap());
}
~~~

~~~text
{"id":7,"name":"Noor"}
~~~

~Serialize~ is a trait, and the derive macro writes its implementation from your fields while compiling. Go and Java usually inspect the type while the program runs. In Rust, a type that cannot be written stops the build. This is what you see without the derive:

~~~text
error[E0277]: the trait bound ${'`'}Courier: serde::Serialize${'`'} is not satisfied
...
     = note: for local types consider adding ${'`'}#[derive(serde::Serialize)]${'`'} to your ${'`'}Courier${'`'} type
~~~

~to_string~ returns a ~Result~, because some values have no JSON form. A map whose keys are lists is one example.

> Remember: derive ~Serialize~ on your type, then let ~serde_json~ handle the quotes and commas.`,
task: ['A city such as `Halle "Saale"` breaks the JSON that `to_json` builds by hand', 'Derive `Serialize` for `Parcel` and return the result of `serde_json::to_string`'],
starter: String.raw`struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn to_json(parcel: &Parcel) -> serde_json::Result<String> {
    Ok(format!(
        r#"{{"code":"{}","city":"{}","grams":{}}}"#,
        parcel.code, parcel.city, parcel.grams
    ))
}

fn main() {
    let parcel = Parcel {
        code: String::from("CL-4821"),
        city: String::from(r#"Halle "Saale""#),
        grams: 1200,
    };
    match to_json(&parcel) {
        Ok(json) => println!("{json}"),
        Err(error) => println!("could not write the parcel: {error}"),
    }
}
`,
tests: String.raw`fn parcel(city: &str) -> Parcel {
    Parcel { code: String::from("CL-4821"), city: String::from(city), grams: 1200 }
}

#[test]
fn writes_every_field() {
    let json = to_json(&parcel("Berlin")).unwrap();
    assert_eq!(json, r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#);
}

#[test]
fn escapes_quotes_in_the_city() {
    let json = to_json(&parcel(r#"Halle "Saale""#)).unwrap();
    assert_eq!(json, r#"{"code":"CL-4821","city":"Halle \"Saale\"","grams":1200}"#);
}`,
solution: String.raw`use serde::Serialize;

#[derive(Serialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn to_json(parcel: &Parcel) -> serde_json::Result<String> {
    serde_json::to_string(parcel)
}

fn main() {
    let parcel = Parcel {
        code: String::from("CL-4821"),
        city: String::from(r#"Halle "Saale""#),
        grams: 1200,
    };
    match to_json(&parcel) {
        Ok(json) => println!("{json}"),
        Err(error) => println!("could not write the parcel: {error}"),
    }
}
`,
expected: String.raw`{"code":"CL-4821","city":"Halle \"Saale\"","grams":1200}`,
hint: 'The derive needs `use serde::Serialize;` at the top. `to_json` already has the return type that `to_string` gives you.',
extra: ['Swap in `serde_json::to_string_pretty` and run it to see the form you would want in a file that people open.'],
wrong: [['serde_json::to_string(parcel)', 'serde_json::to_string_pretty(parcel)'], ['serde_json::to_string(parcel)', 'serde_json::to_string(&parcel.code)']],
snippets: [
{ compiles: true, stdout: '{"id":7,"name":"Noor"}', code: String.raw`use serde::Serialize;

#[derive(Serialize)]
struct Courier {
    id: u32,
    name: String,
}

fn main() {
    let noor = Courier { id: 7, name: String::from("Noor") };
    println!("{}", serde_json::to_string(&noor).unwrap());
}` },
{ compiles: false, errorCode: 'E0277', stderr: 'for local types consider adding `#[derive(serde::Serialize)]` to your `Courier` type', code: String.raw`struct Courier {
    id: u32,
    name: String,
}

fn main() {
    let noor = Courier { id: 7, name: String::from("Noor") };
    println!("{}", serde_json::to_string(&noor).unwrap());
}` },
{ compiles: true, stdout: 'true', code: String.raw`use std::collections::BTreeMap;

fn main() {
    let map = BTreeMap::from([(vec![1, 2], "x")]);
    println!("{}", serde_json::to_string(&map).is_err());
}` }] },

{ id: 'from-json', bin: 'cli_02_from_json', title: 'Read it back', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`Reading goes the other way with the ~Deserialize~ trait and ~serde_json::from_str~.

~~~rust
use serde::Deserialize;

#[derive(Deserialize)]
struct Courier {
    id: u32,
    name: String,
}

fn main() {
    for text in [r#"{"id":7,"name":"Noor"}"#, r#"{"id":7}"#, r#"{"id":"7","name":"Noor"}"#] {
        match serde_json::from_str::<Courier>(text) {
            Ok(courier) => println!("{} {}", courier.id, courier.name),
            Err(error) => println!("{error}"),
        }
    }
}
~~~

~~~text
7 Noor
missing field ${'`'}name${'`'} at line 1 column 8
invalid type: string "7", expected u32 at line 1 column 9
~~~

The type decides what counts as valid, so ~from_str~ must know it. Name it with ~::<Courier>~, or let a return type name it.

Look at the last two lines. The text was valid JSON both times, but it did not describe a ~Courier~. In JavaScript, ~JSON.parse~ would accept it, and the missing name would surface later in some other function. Here you hold either a complete ~Courier~ or an error that says what is wrong and where.

Two rules are worth knowing now. A field in the JSON that your struct does not have is skipped. A missing field is an error, unless its type is ~Option~, which becomes ~None~.

A file can be edited by hand or cut off by a full disk, so bad input is normal for this tool. Calling ~unwrap~ would answer Mara with a panic.`,
task: ['Pim opened a damaged parcel file and the tool panicked', 'Make `describe` return `bad parcel: ` followed by the error, instead of panicking'],
starter: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn describe(text: &str) -> String {
    let parcel: Parcel = serde_json::from_str(text).unwrap();
    format!("{} to {}, {} g", parcel.code, parcel.city, parcel.grams)
}

fn main() {
    println!("{}", describe(r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#));
    println!("{}", describe(r#"{"code":"CL-4821","city":"Berlin"}"#));
}
`,
tests: String.raw`#[test]
fn describes_a_good_parcel() {
    let text = r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#;
    assert_eq!(describe(text), "CL-4821 to Berlin, 1200 g");
}

#[test]
fn names_the_missing_field() {
    let text = r#"{"code":"CL-4821","city":"Berlin"}"#;
    assert_eq!(describe(text), "bad parcel: missing field ${'`'}grams${'`'} at line 1 column 34");
}

#[test]
fn reports_a_weight_below_zero() {
    let answer = describe(r#"{"code":"CL-4821","city":"Berlin","grams":-5}"#);
    assert!(answer.starts_with("bad parcel: invalid value"), "{answer}");
}

#[test]
fn reports_a_file_that_was_cut_off() {
    let answer = describe(r#"{"code":"CL-48"#);
    assert!(answer.starts_with("bad parcel: EOF"), "{answer}");
}`,
solution: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn describe(text: &str) -> String {
    match serde_json::from_str::<Parcel>(text) {
        Ok(parcel) => format!("{} to {}, {} g", parcel.code, parcel.city, parcel.grams),
        Err(error) => format!("bad parcel: {error}"),
    }
}

fn main() {
    println!("{}", describe(r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#));
    println!("{}", describe(r#"{"code":"CL-4821","city":"Berlin"}"#));
}
`,
hint: 'Match on the `Result` that `from_str` returns. The error can go straight into `format!`.',
wrong: [['bad parcel: {error}', 'bad parcel'], ['grams: u32', 'grams: i64']],
snippets: [
{ compiles: true, stdout: '7 Noor\nmissing field `name` at line 1 column 8\ninvalid type: string "7", expected u32 at line 1 column 9', code: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
struct Courier {
    id: u32,
    name: String,
}

fn main() {
    for text in [r#"{"id":7,"name":"Noor"}"#, r#"{"id":7}"#, r#"{"id":"7","name":"Noor"}"#] {
        match serde_json::from_str::<Courier>(text) {
            Ok(courier) => println!("{} {}", courier.id, courier.name),
            Err(error) => println!("{error}"),
        }
    }
}` },
{ compiles: true, stdout: '7 true', code: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
struct Courier {
    id: u32,
    name: Option<String>,
}

fn main() {
    let courier: Courier = serde_json::from_str(r#"{"id":7,"van":"B"}"#).unwrap();
    println!("{} {}", courier.id, courier.name.is_none());
}` }] },

{ id: 'other-names', bin: 'cli_03_other_names', title: 'Names that differ from Rust', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Noor's courier app exports its scans as JSON, and the tool should read them. The app is written in JavaScript, so its field names look like ~courierId~. Rust fields use ~snake_case~, and serde compares names exactly.

You could name the Rust field ~courierId~, but the compiler would warn, and another system's style would spread through your code. Tell serde about the difference with an attribute instead:

~~~rust
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Handover {
    courier_id: u32,
    #[serde(rename = "type")]
    kind: String,
}

fn main() {
    let text = r#"{"courierId":7,"type":"van"}"#;
    let handover: Handover = serde_json::from_str(text).unwrap();
    println!("{} {}", handover.courier_id, handover.kind); // 7 van
}
~~~

~rename_all~ covers every field of the struct. ~rename~ sets one name and wins over it. You need it here because ~type~ is a Rust keyword and cannot be a plain field name.

These attributes are checked in two places. A style that serde does not know stops the build:

~~~text
error: unknown rename rule ${'`'}rename_all = "camel"${'`'}, expected one of "lowercase", "UPPERCASE", "PascalCase", "camelCase", "snake_case", "SCREAMING_SNAKE_CASE", "kebab-case", "SCREAMING-KEBAB-CASE"
~~~

A forgotten attribute compiles, because the compiler never sees the JSON. You find out when the program runs, with a message such as ~missing field~ and the name serde looked for. A test with one sample from the other system catches it early.`,
task: ['Every scan from the courier app fails with a missing field', 'Add serde attributes to `Scan` so that it reads the JSON in `main`, and keep the Rust field names'],
starter: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
struct Scan {
    tracking_code: String,
    hub_name: String,
    kind: String,
}

fn read_scan(text: &str) -> serde_json::Result<Scan> {
    serde_json::from_str(text)
}

fn main() {
    match read_scan(r#"{"trackingCode":"CL-4821","hubName":"NORTH","type":"intake"}"#) {
        Ok(scan) => println!("{} {} {}", scan.tracking_code, scan.hub_name, scan.kind),
        Err(error) => println!("bad scan: {error}"),
    }
}
`,
tests: String.raw`#[test]
fn reads_a_scan_from_the_app() {
    let text = r#"{"trackingCode":"CL-4821","hubName":"NORTH","type":"intake"}"#;
    let scan = read_scan(text).unwrap();
    assert_eq!(scan.tracking_code, "CL-4821");
    assert_eq!(scan.hub_name, "NORTH");
    assert_eq!(scan.kind, "intake");
}

#[test]
fn asks_for_the_name_the_app_uses() {
    let error = read_scan(r#"{"trackingCode":"CL-4821","hubName":"NORTH"}"#).err().unwrap();
    assert!(error.to_string().starts_with("missing field ${'`'}type${'`'}"), "{error}");
}`,
solution: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Scan {
    tracking_code: String,
    hub_name: String,
    #[serde(rename = "type")]
    kind: String,
}

fn read_scan(text: &str) -> serde_json::Result<Scan> {
    serde_json::from_str(text)
}

fn main() {
    match read_scan(r#"{"trackingCode":"CL-4821","hubName":"NORTH","type":"intake"}"#) {
        Ok(scan) => println!("{} {} {}", scan.tracking_code, scan.hub_name, scan.kind),
        Err(error) => println!("bad scan: {error}"),
    }
}
`,
expected: 'CL-4821 NORTH intake',
hint: 'One attribute on the struct handles two of the fields. The third has a different word in the JSON, so it needs its own.',
wrong: [['"camelCase"', '"PascalCase"'], ['#[serde(rename = "type")]', '#[serde(default)]']],
snippets: [
{ compiles: true, stdout: '7 van', code: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Handover {
    courier_id: u32,
    #[serde(rename = "type")]
    kind: String,
}

fn main() {
    let text = r#"{"courierId":7,"type":"van"}"#;
    let handover: Handover = serde_json::from_str(text).unwrap();
    println!("{} {}", handover.courier_id, handover.kind);
}` },
{ compiles: false, stderr: 'unknown rename rule `rename_all = "camel"`, expected one of "lowercase", "UPPERCASE", "PascalCase", "camelCase", ', code: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camel")]
struct Handover {
    courier_id: u32,
}

fn main() {
    let handover: Handover = serde_json::from_str(r#"{"courierId":7}"#).unwrap();
    println!("{}", handover.courier_id);
}` },
{ compiles: true, warning: 'should have a snake case name', code: String.raw`struct Handover {
    courierId: u32,
}

fn main() {
    println!("{}", Handover { courierId: 7 }.courierId);
}` }] },

{ id: 'status-enum', bin: 'cli_04_status_enum', title: 'Store a status in JSON', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A parcel has a status, and some statuses carry data, such as the courier who has the parcel. The file must keep both. serde can derive the traits for an enum too, and by default the shape of the JSON depends on the variant:

~~~rust
use serde::Serialize;

#[derive(Serialize)]
enum Event {
    Intake,
    Loaded { van: u32 },
}

fn main() {
    println!("{}", serde_json::to_string(&Event::Intake).unwrap());
    println!("{}", serde_json::to_string(&Event::Loaded { van: 3 }).unwrap());
}
~~~

~~~text
"Intake"
{"Loaded":{"van":3}}
~~~

A variant without data becomes a string. A variant with fields becomes an object, with the variant name as its only key. Other programs must then check which of the two they got.

You can ask for one flat shape instead. ~#[serde(tag = "state")]~ always writes an object, puts the variant name under the key ~state~, and places the fields beside it. ~rename_all = "snake_case"~ renames the variants, so ~OutForDelivery~ is written as ~out_for_delivery~.

The names must match exactly when you read. Suppose the enum has the tag but no ~rename_all~, and the file says ~"loaded"~. The program compiles, and reading fails while it runs:

~~~text
unknown variant ${'`'}loaded${'`'}, expected ${'`'}Intake${'`'} or ${'`'}Loaded${'`'} at line 1 column 17
~~~

The message lists the names serde accepts. Compare them with the text in the file to find the missing attribute.

> Remember: the JSON shape of an enum is a choice, so make it before other programs depend on it.`,
task: ['Pim\'s tracking page expects a status such as `{"state":"out_for_delivery","courier":7}`', 'Add one serde attribute to `Status` so that it writes and reads that shape'],
starter: String.raw`use serde::{Deserialize, Serialize};

#[derive(Debug, PartialEq, Serialize, Deserialize)]
enum Status {
    Received,
    Sorted,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
    Delivered,
}

fn main() {
    let status = Status::OutForDelivery { courier: 7 };
    println!("{}", serde_json::to_string(&status).unwrap());

    let text = r#"{"state":"out_for_delivery","courier":7}"#;
    match serde_json::from_str::<Status>(text) {
        Ok(status) => println!("{status:?}"),
        Err(error) => println!("bad status: {error}"),
    }
}
`,
tests: String.raw`#[test]
fn writes_a_flat_object() {
    let json = serde_json::to_string(&Status::OutForDelivery { courier: 7 }).unwrap();
    assert_eq!(json, r#"{"state":"out_for_delivery","courier":7}"#);
}

#[test]
fn writes_an_object_without_data_too() {
    let json = serde_json::to_string(&Status::Received).unwrap();
    assert_eq!(json, r#"{"state":"received"}"#);
}

#[test]
fn reads_a_parcel_in_a_locker() {
    let status: Status = serde_json::from_str(r#"{"state":"in_locker","locker":12}"#).unwrap();
    assert_eq!(status, Status::InLocker { locker: 12 });
}`,
solution: String.raw`use serde::{Deserialize, Serialize};

#[derive(Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "state", rename_all = "snake_case")]
enum Status {
    Received,
    Sorted,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
    Delivered,
}

fn main() {
    let status = Status::OutForDelivery { courier: 7 };
    println!("{}", serde_json::to_string(&status).unwrap());

    let text = r#"{"state":"out_for_delivery","courier":7}"#;
    match serde_json::from_str::<Status>(text) {
        Ok(status) => println!("{status:?}"),
        Err(error) => println!("bad status: {error}"),
    }
}
`,
expected: String.raw`{"state":"out_for_delivery","courier":7}
OutForDelivery { courier: 7 }`,
hint: 'The attribute goes on the enum itself. It needs two settings: one names the key, the other the naming style.',
wrong: [['tag = "state", rename_all = "snake_case"', 'tag = "state"'], ['tag = "state", rename_all = "snake_case"', 'tag = "status", rename_all = "snake_case"'], ['rename_all = "snake_case"', 'rename_all = "lowercase"']],
snippets: [
{ compiles: true, stdout: '"Intake"\n{"Loaded":{"van":3}}', code: String.raw`use serde::Serialize;

#[derive(Serialize)]
enum Event {
    Intake,
    Loaded { van: u32 },
}

fn main() {
    println!("{}", serde_json::to_string(&Event::Intake).unwrap());
    println!("{}", serde_json::to_string(&Event::Loaded { van: 3 }).unwrap());
}` },
{ compiles: true, stdout: 'unknown variant `loaded`, expected `Intake` or `Loaded` at line 1 column 17', code: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
#[serde(tag = "state")]
enum Event {
    Intake,
    Loaded { van: u32 },
}

fn main() {
    match serde_json::from_str::<Event>(r#"{"state":"loaded","van":3}"#) {
        Ok(Event::Intake) => println!("intake"),
        Ok(Event::Loaded { van }) => println!("{van}"),
        Err(error) => println!("{error}"),
    }
}` }] },

{ id: 'old-files', bin: 'cli_05_old_files', title: 'Load files from last month', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Mara now wants each parcel to keep its scans, so ~Parcel~ gets a new field, ~scans: Vec<String>~. The new code compiles, but the file saved last month has no such field, and reading it fails with ~missing field~. Your program changed, and the data on disk did not.

Two attributes on the new field solve this:

~~~rust
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct Van {
    plate: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    notes: Vec<String>,
}

fn main() {
    let van: Van = serde_json::from_str(r#"{"plate":"B-7"}"#).unwrap();
    println!("{}", van.notes.len());
    println!("{}", serde_json::to_string(&van).unwrap());
}
~~~

~~~text
0
{"plate":"B-7"}
~~~

~default~ fills a missing field with the default value of its type, which is an empty list for a ~Vec~. ~skip_serializing_if~ takes the path of a function. serde calls it with the field, and leaves the field out when it returns ~true~. A van without notes is then written the way it was before.

~default~ also hides mistakes. serde skips names it does not know, so a file that says ~"note"~ instead of ~"notes"~ loads without any error, and the list is empty. The next save drops the misspelled entry for good. The attribute ~#[serde(deny_unknown_fields)]~ on the struct rejects such a file, but then an older copy of your tool cannot read a newer file.

> Remember: a new field needs an answer for every file that was written without it.`,
task: ['The tool cannot read last month\'s parcels since `scans` was added', 'Make a missing `scans` load as an empty list, and leave an empty list out when writing'],
starter: String.raw`use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
    scans: Vec<String>,
}

fn main() {
    let old = r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#;
    match serde_json::from_str::<Parcel>(old) {
        Ok(parcel) => println!("{}", serde_json::to_string(&parcel).unwrap()),
        Err(error) => println!("bad parcel: {error}"),
    }
}
`,
tests: String.raw`const OLD: &str = r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#;

#[test]
fn loads_a_parcel_without_scans() {
    let parcel: Parcel = serde_json::from_str(OLD).unwrap();
    assert!(parcel.scans.is_empty());
}

#[test]
fn leaves_an_empty_list_out() {
    let parcel = Parcel { code: "CL-4821".into(), city: "Berlin".into(), grams: 1200, scans: Vec::new() };
    assert_eq!(serde_json::to_string(&parcel).unwrap(), OLD);
}

#[test]
fn keeps_the_scans_it_has() {
    let text = r#"{"code":"CL-4821","city":"Berlin","grams":1200,"scans":["CL-4821@NORTH"]}"#;
    let parcel: Parcel = serde_json::from_str(text).unwrap();
    assert_eq!(parcel.scans, ["CL-4821@NORTH"]);
    assert_eq!(serde_json::to_string(&parcel).unwrap(), text);
}`,
solution: String.raw`use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    scans: Vec<String>,
}

fn main() {
    let old = r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#;
    match serde_json::from_str::<Parcel>(old) {
        Ok(parcel) => println!("{}", serde_json::to_string(&parcel).unwrap()),
        Err(error) => println!("bad parcel: {error}"),
    }
}
`,
expected: String.raw`{"code":"CL-4821","city":"Berlin","grams":1200}`,
hint: 'Both settings fit in one `serde` attribute above the field. The function that asks a list whether it is empty is written as a string.',
wrong: [['default, skip_serializing_if = "Vec::is_empty"', 'default'], ['default, skip_serializing_if = "Vec::is_empty"', 'skip_serializing_if = "Vec::is_empty"'], ['default, skip_serializing_if = "Vec::is_empty"', 'skip']],
snippets: [
{ compiles: true, stdout: '0\n{"plate":"B-7"}', code: String.raw`use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct Van {
    plate: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    notes: Vec<String>,
}

fn main() {
    let van: Van = serde_json::from_str(r#"{"plate":"B-7"}"#).unwrap();
    println!("{}", van.notes.len());
    println!("{}", serde_json::to_string(&van).unwrap());
}` },
{ compiles: true, stdout: 'missing field `notes` at line 1 column 15', code: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
struct Van {
    plate: String,
    notes: Vec<String>,
}

fn main() {
    match serde_json::from_str::<Van>(r#"{"plate":"B-7"}"#) {
        Ok(van) => println!("{} {}", van.plate, van.notes.len()),
        Err(error) => println!("{error}"),
    }
}` },
{ compiles: true, stdout: '0\nunknown field `note`, expected `notes` at line 1 column 7', code: String.raw`use serde::Deserialize;

#[derive(Deserialize)]
struct Loose {
    #[serde(default)]
    notes: Vec<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Strict {
    #[serde(default)]
    notes: Vec<String>,
}

fn main() {
    let text = r#"{"note":["flat tyre"]}"#;
    println!("{}", serde_json::from_str::<Loose>(text).unwrap().notes.len());
    match serde_json::from_str::<Strict>(text) {
        Ok(van) => println!("{}", van.notes.len()),
        Err(error) => println!("{error}"),
    }
}` }] },

{ id: 'save-load', bin: 'cli_06_save_load', title: 'Save and load the depot', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`So far the JSON has lived in string literals. Now it moves into a file. The depot becomes one struct that holds every parcel, so the file has one top value, and you can add more fields to it later.

Saving means turning the struct into text and writing the text. Loading is the same two moves backwards. ~std::fs::write~ and ~std::fs::read_to_string~ handle the file in one call each.

Both ~save~ and ~load~ return ~io::Result~, although serde_json has its own error type. ~?~ still works on both, because serde_json provides the conversion from its error into ~io::Error~. Text that is not the expected JSON becomes the kind ~InvalidData~. Text that stops too early becomes ~UnexpectedEof~:

~~~rust
use std::io;

fn parse(text: &str) -> io::Result<Vec<u32>> {
    Ok(serde_json::from_str(text)?)
}

fn main() {
    println!("{:?}", parse("no").unwrap_err().kind());
    println!("{:?}", parse("[1,").unwrap_err().kind());
}
~~~

~~~text
InvalidData
UnexpectedEof
~~~

The ~Ok(...?)~ around the call matters. ~?~ converts the error on the way out, while returning the result of ~from_str~ directly would be a type mismatch.

Mara will open this file when something looks wrong. ~to_string_pretty~ puts each field on its own line, which costs a few bytes and saves her from reading one long line.

> Remember: keep reading and writing in two methods, so the rest of the tool never touches JSON.`,
task: ['`save` and `load` are empty, so every parcel is lost when the tool stops', 'Make `save` write the depot to `path` as pretty JSON', 'Make `load` read it back, and return an error when it cannot'],
starter: String.raw`use serde::{Deserialize, Serialize};
use std::{fs, io, path::Path};

#[derive(Debug, PartialEq, Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

#[derive(Debug, PartialEq, Serialize, Deserialize)]
struct Depot {
    parcels: Vec<Parcel>,
}

impl Depot {
    fn save(&self, path: &Path) -> io::Result<()> {
        Ok(())
    }

    fn load(path: &Path) -> io::Result<Depot> {
        Ok(Depot { parcels: Vec::new() })
    }
}

fn main() -> io::Result<()> {
    let path = std::env::temp_dir().join("parcels_main.json");
    let parcel = Parcel { code: "CL-4821".into(), city: "Berlin".into(), grams: 1200 };
    Depot { parcels: vec![parcel] }.save(&path)?;
    println!("{} parcel loaded", Depot::load(&path)?.parcels.len());
    Ok(())
}
`,
tests: String.raw`fn temp(name: &str) -> std::path::PathBuf {
    std::env::temp_dir().join(format!("cli_06_{name}.json"))
}

fn depot() -> Depot {
    Depot { parcels: vec![Parcel { code: "CL-4821".into(), city: "Berlin".into(), grams: 1200 }] }
}

#[test]
fn loads_what_it_saved() {
    let path = temp("round_trip");
    depot().save(&path).unwrap();
    assert_eq!(Depot::load(&path).unwrap(), depot());
}

#[test]
fn writes_a_file_that_people_can_read() {
    let path = temp("pretty");
    depot().save(&path).unwrap();
    let text = fs::read_to_string(&path).unwrap();
    assert!(text.starts_with("{\n  \"parcels\": ["), "{text}");
}

#[test]
fn refuses_text_that_is_not_json() {
    let path = temp("damaged");
    fs::write(&path, "not json").unwrap();
    assert_eq!(Depot::load(&path).unwrap_err().kind(), io::ErrorKind::InvalidData);
}

#[test]
fn reports_a_file_that_is_not_there() {
    let path = temp("never_written");
    assert_eq!(Depot::load(&path).unwrap_err().kind(), io::ErrorKind::NotFound);
}`,
solution: String.raw`use serde::{Deserialize, Serialize};
use std::{fs, io, path::Path};

#[derive(Debug, PartialEq, Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

#[derive(Debug, PartialEq, Serialize, Deserialize)]
struct Depot {
    parcels: Vec<Parcel>,
}

impl Depot {
    fn save(&self, path: &Path) -> io::Result<()> {
        let json = serde_json::to_string_pretty(self)?;
        fs::write(path, json)
    }

    fn load(path: &Path) -> io::Result<Depot> {
        let text = fs::read_to_string(path)?;
        Ok(serde_json::from_str(&text)?)
    }
}

fn main() -> io::Result<()> {
    let path = std::env::temp_dir().join("parcels_main.json");
    let parcel = Parcel { code: "CL-4821".into(), city: "Berlin".into(), grams: 1200 };
    Depot { parcels: vec![parcel] }.save(&path)?;
    println!("{} parcel loaded", Depot::load(&path)?.parcels.len());
    Ok(())
}
`,
expected: '1 parcel loaded',
hint: 'Each method is two lines: one for serde_json and one for `std::fs`. Put `?` on whatever can fail before the last expression.',
wrong: [['to_string_pretty', 'to_string'], ['Ok(serde_json::from_str(&text)?)', 'Ok(serde_json::from_str(&text).unwrap_or(Depot { parcels: Vec::new() }))'], ['let text = fs::read_to_string(path)?;', 'let text = fs::read_to_string(path).unwrap_or_else(|_| r#"{"parcels":[]}"#.to_string());']],
snippets: [
{ compiles: true, stdout: 'InvalidData\nUnexpectedEof', code: String.raw`use std::io;

fn parse(text: &str) -> io::Result<Vec<u32>> {
    Ok(serde_json::from_str(text)?)
}

fn main() {
    println!("{:?}", parse("no").unwrap_err().kind());
    println!("{:?}", parse("[1,").unwrap_err().kind());
}` },
{ compiles: false, errorCode: 'E0308', code: String.raw`use std::io;

fn parse(text: &str) -> io::Result<Vec<u32>> {
    serde_json::from_str(text)
}

fn main() {
    println!("{}", parse("[]").is_ok());
}` }] },

{ id: 'first-run', bin: 'cli_07_first_run', title: 'The first run has no file', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`On Mara's first day with the tool there is no parcel file. ~load~ returns an error, so she cannot even add a first parcel. A missing file should mean an empty depot.

The tempting fix is to treat every failed load as an empty depot. Think about what happens next. The file has one damaged character, ~load~ answers with no parcels, Mara adds one, and ~save~ writes a depot with one parcel over the old file. A typo has now become lost data.

Only one failure means that there is nothing to lose: the file does not exist. ~io::Error~ tells you which failure you have through ~kind()~, and a match guard can pick that one out:

~~~rust
use std::io::ErrorKind;

fn main() {
    let path = std::env::temp_dir().join("no_such_settings.txt");
    match std::fs::read_to_string(&path) {
        Ok(text) => println!("read {} bytes", text.len()),
        Err(error) if error.kind() == ErrorKind::NotFound => println!("using defaults"),
        Err(error) => println!("cannot read settings: {error}"),
    }
}
~~~

~~~text
using defaults
~~~

The last arm covers a denied permission, a folder where the file should be, and everything else. Those mean that data may be there and you cannot see it. Return the error and let a person look.

A file that reads fine but does not parse is the same case, so its error must pass through too.

> Remember: recover from the failure you understand, and report all the others.`,
task: ['Mara cannot add her first parcel, because `load` fails without a file', 'Make `load` return an empty depot when the file does not exist', 'Every other problem must stay an error'],
starter: String.raw`use serde::{Deserialize, Serialize};
use std::{fs, io, path::Path};

#[derive(Debug, Default, PartialEq, Serialize, Deserialize)]
struct Depot {
    parcels: Vec<String>,
}

fn load(path: &Path) -> io::Result<Depot> {
    let text = fs::read_to_string(path)?;
    Ok(serde_json::from_str(&text)?)
}

fn main() {
    let path = std::env::temp_dir().join("parcels_first_run.json");
    match load(&path) {
        Ok(depot) => println!("{} parcels", depot.parcels.len()),
        Err(error) => println!("cannot load: {error}"),
    }
}
`,
tests: String.raw`fn temp(name: &str) -> std::path::PathBuf {
    std::env::temp_dir().join(format!("cli_07_{name}"))
}

#[test]
fn starts_empty_without_a_file() {
    assert_eq!(load(&temp("never_written.json")).unwrap(), Depot::default());
}

#[test]
fn loads_a_file_that_is_there() {
    let path = temp("good.json");
    fs::write(&path, r#"{"parcels":["CL-4821"]}"#).unwrap();
    assert_eq!(load(&path).unwrap().parcels, ["CL-4821"]);
}

#[test]
fn keeps_a_damaged_file_an_error() {
    let path = temp("damaged.json");
    fs::write(&path, r#"{"parcels":["CL-48"#).unwrap();
    assert!(load(&path).is_err());
}

#[test]
fn keeps_an_unreadable_path_an_error() {
    let path = temp("a_folder");
    fs::create_dir_all(&path).unwrap();
    assert!(load(&path).is_err());
}`,
solution: String.raw`use serde::{Deserialize, Serialize};
use std::{fs, io, path::Path};

#[derive(Debug, Default, PartialEq, Serialize, Deserialize)]
struct Depot {
    parcels: Vec<String>,
}

fn load(path: &Path) -> io::Result<Depot> {
    match fs::read_to_string(path) {
        Ok(text) => Ok(serde_json::from_str(&text)?),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(Depot::default()),
        Err(error) => Err(error),
    }
}

fn main() {
    let path = std::env::temp_dir().join("parcels_first_run.json");
    match load(&path) {
        Ok(depot) => println!("{} parcels", depot.parcels.len()),
        Err(error) => println!("cannot load: {error}"),
    }
}
`,
expected: '0 parcels',
hint: 'Replace the first `?` with a `match` on what `read_to_string` returns. It needs three arms, and `Depot` already derives `Default`.',
wrong: [['Err(error) => Err(error),', 'Err(_) => Ok(Depot::default()),'], ['Ok(serde_json::from_str(&text)?)', 'Ok(serde_json::from_str(&text).unwrap_or_default())'], ['match fs::read_to_string(path) {', 'if fs::read_to_string(path).is_err() {\n        return Ok(Depot::default());\n    }\n    match fs::read_to_string(path) {']],
snippets: [
{ compiles: true, stdout: 'using defaults', code: String.raw`use std::io::ErrorKind;

fn main() {
    let path = std::env::temp_dir().join("no_such_settings.txt");
    match std::fs::read_to_string(&path) {
        Ok(text) => println!("read {} bytes", text.len()),
        Err(error) if error.kind() == ErrorKind::NotFound => println!("using defaults"),
        Err(error) => println!("cannot read settings: {error}"),
    }
}` }] },

{ id: 'safe-save', bin: 'cli_08_safe_save', title: 'Replace the file in one move', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~fs::write~ empties the file and then fills it. If the power fails or the process is killed between those two moments, the old parcels are gone and the new ones are not all there. You can see the first half with ~File::create~, which also empties an existing file:

~~~rust
use std::fs;

fn main() {
    let path = std::env::temp_dir().join("half_saved.json");
    fs::write(&path, "[1,2,3]").unwrap();
    let _file = fs::File::create(&path).unwrap();
    println!("{} bytes left", fs::read(&path).unwrap().len());
}
~~~

~~~text
0 bytes left
~~~

The fix is to leave the old file alone while you write the new one:

1. Write the new text to a second file beside it, such as ~parcels.json.tmp~.
2. Call ~sync_all~ on that file. It asks the system to put the data on disk, and reports a failure that closing the file would ignore.
3. Call ~fs::rename~ to give the new file the old name.

A save that stops before the rename leaves the old file as it was. The standard library documents that ~rename~ replaces an existing destination, and that it does not work across mount points. That is why the temporary file goes in the same folder. On Unix it currently uses the system's ~rename~ call, and Windows differs in some cases. The documentation makes no promise about a power cut, so you still want backups.

~path.with_added_extension("tmp")~ builds the temporary name from ~parcels.json~. You need the ~std::io::Write~ trait for ~write_all~.

> Remember: build the new file completely, and only then let it take the old name.`,
task: ['A save that stops halfway must not damage Mara\'s file', 'Change `save` to write `<path>.tmp` with `File::create`, sync it, and rename it over `path`'],
starter: String.raw`use std::fs::{self, File};
use std::io::{self, Write};
use std::path::Path;

fn save(path: &Path, json: &str) -> io::Result<()> {
    fs::write(path, json)
}

fn main() -> io::Result<()> {
    let path = std::env::temp_dir().join("parcels_safe.json");
    save(&path, r#"{"parcels":["CL-4821"]}"#)?;
    println!("{}", fs::read_to_string(&path)?);
    Ok(())
}
`,
tests: String.raw`fn temp(name: &str) -> std::path::PathBuf {
    std::env::temp_dir().join(format!("cli_08_{name}.json"))
}

#[test]
fn replaces_the_old_text() {
    let path = temp("replace");
    fs::write(&path, "old and much longer than the new text").unwrap();
    save(&path, "new").unwrap();
    assert_eq!(fs::read_to_string(&path).unwrap(), "new");
}

#[test]
fn leaves_no_temporary_file() {
    let path = temp("clean");
    save(&path, "new").unwrap();
    assert!(!path.with_added_extension("tmp").exists());
}

#[test]
fn keeps_the_old_file_when_the_save_fails() {
    let path = temp("blocked");
    fs::write(&path, "old").unwrap();
    // A folder with the temporary name makes File::create fail.
    fs::create_dir_all(path.with_added_extension("tmp")).unwrap();
    assert!(save(&path, "new").is_err());
    assert_eq!(fs::read_to_string(&path).unwrap(), "old");
}`,
solution: String.raw`use std::fs::{self, File};
use std::io::{self, Write};
use std::path::Path;

fn save(path: &Path, json: &str) -> io::Result<()> {
    let tmp = path.with_added_extension("tmp");
    let mut file = File::create(&tmp)?;
    file.write_all(json.as_bytes())?;
    file.sync_all()?;
    fs::rename(&tmp, path)
}

fn main() -> io::Result<()> {
    let path = std::env::temp_dir().join("parcels_safe.json");
    save(&path, r#"{"parcels":["CL-4821"]}"#)?;
    println!("{}", fs::read_to_string(&path)?);
    Ok(())
}
`,
expected: String.raw`{"parcels":["CL-4821"]}`,
hint: 'The body is five lines: the temporary path, create, write, sync and rename. Every failure before the rename should leave through `?`.',
wrong: [['with_added_extension("tmp")', 'with_extension("tmp")'], ['fs::rename(&tmp, path)', 'fs::copy(&tmp, path).map(|_| ())'], ['let mut file = File::create(&tmp)?;\n    file.write_all(json.as_bytes())?;\n    file.sync_all()?;\n    fs::rename(&tmp, path)', 'if let Ok(mut file) = File::create(&tmp) {\n        file.write_all(json.as_bytes())?;\n        file.sync_all()?;\n        return fs::rename(&tmp, path);\n    }\n    fs::write(path, json)']],
snippets: [
{ compiles: true, stdout: '0 bytes left', code: String.raw`use std::fs;

fn main() {
    let path = std::env::temp_dir().join("half_saved.json");
    fs::write(&path, "[1,2,3]").unwrap();
    let _file = fs::File::create(&path).unwrap();
    println!("{} bytes left", fs::read(&path).unwrap().len());
}` }] },

{ id: 'clap-args', bin: 'cli_09_clap_args', title: 'Let clap read the arguments', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Mara types words after the program name, and the tool has to turn them into values. You did that by hand with a key-value store: split, match, and write every error message yourself. The **clap** crate does this work from a struct. You describe what you accept, and clap parses, checks and explains it.

~~~rust
use clap::Parser;

/// Prints shelf labels.
#[derive(Parser)]
struct Cli {
    /// Shelf to label
    shelf: String,
    /// How many labels to print
    #[arg(long, default_value_t = 1)]
    copies: u8,
}

fn main() {
    let help = Cli::try_parse_from(["label", "--help"]);
    println!("{}", help.err().unwrap());
}
~~~

~~~text
Prints shelf labels

Usage: label [OPTIONS] <SHELF>

Arguments:
  <SHELF>  Shelf to label

Options:
      --copies <COPIES>  How many labels to print [default: 1]
  -h, --help             Print help
~~~

A plain field is a positional argument. ~#[arg(long)]~ makes it a named option, ~--copies~. The ~///~ comments become the help text, so the help cannot drift away from the code. ~default_value_t~ takes a value of the field's type. ~default_value~ takes text and parses it, which suits a ~PathBuf~.

The finished tool calls ~Cli::parse()~, which reads the arguments of the program and exits with a message when they are wrong. Here the program gets no arguments, so you pass them yourself. ~parse_from~ takes a list whose first item is the program name. ~try_parse_from~ returns an error instead of exiting, which tests need.`,
task: ['Mara wants `parcel CL-4821` to use `parcels.json`, and `--file` to choose another file', 'Make `file` a `--file` option with that default', 'Add the doc comments `Tracking code of the parcel` and `File that holds the parcels`'],
starter: String.raw`use clap::Parser;
use std::path::PathBuf;

/// Keeps track of parcels at the depot.
#[derive(Parser)]
struct Cli {
    code: String,
    file: PathBuf,
}

fn main() {
    let cli = Cli::parse_from(["parcel", "CL-4821"]);
    println!("{} in {}", cli.code, cli.file.display());
}
`,
tests: String.raw`#[test]
fn uses_parcels_json_by_default() {
    let cli = Cli::try_parse_from(["parcel", "CL-4821"]).unwrap();
    assert_eq!(cli.code, "CL-4821");
    assert_eq!(cli.file, PathBuf::from("parcels.json"));
}

#[test]
fn takes_another_file() {
    let cli = Cli::try_parse_from(["parcel", "--file", "north.json", "CL-4821"]).unwrap();
    assert_eq!(cli.file, PathBuf::from("north.json"));
}

#[test]
fn still_needs_a_code() {
    assert!(Cli::try_parse_from(["parcel"]).is_err());
}

#[test]
fn explains_itself() {
    let help = Cli::try_parse_from(["parcel", "--help"]).err().unwrap().to_string();
    assert!(help.contains("Tracking code of the parcel"), "{help}");
    assert!(help.contains("File that holds the parcels"), "{help}");
}`,
solution: String.raw`use clap::Parser;
use std::path::PathBuf;

/// Keeps track of parcels at the depot.
#[derive(Parser)]
struct Cli {
    /// Tracking code of the parcel
    code: String,
    /// File that holds the parcels
    #[arg(long, default_value = "parcels.json")]
    file: PathBuf,
}

fn main() {
    let cli = Cli::parse_from(["parcel", "CL-4821"]);
    println!("{} in {}", cli.code, cli.file.display());
}
`,
expected: 'CL-4821 in parcels.json',
hint: 'One `arg` attribute holds both settings for `file`. A doc comment starts with three slashes and sits above its field.',
wrong: [['long, default_value = "parcels.json"', 'default_value = "parcels.json"'], ['default_value = "parcels.json"', 'default_value = "data.json"'], ['    /// File that holds the parcels\n', '']],
snippets: [
{ compiles: true, stdout: 'Prints shelf labels\n\nUsage: label [OPTIONS] <SHELF>\n\nArguments:\n  <SHELF>  Shelf to label\n\nOptions:\n      --copies <COPIES>  How many labels to print [default: 1]\n  -h, --help             Print help\n', code: String.raw`use clap::Parser;

/// Prints shelf labels.
#[derive(Parser)]
struct Cli {
    /// Shelf to label
    shelf: String,
    /// How many labels to print
    #[arg(long, default_value_t = 1)]
    copies: u8,
}

fn main() {
    let help = Cli::try_parse_from(["label", "--help"]);
    println!("{}", help.err().unwrap());
}` }] },

{ id: 'subcommands', bin: 'cli_10_subcommands', title: 'One command each', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`The tool has several jobs: add a parcel, scan it, list the depot and show one parcel. Each job takes different arguments, and an enum describes that exactly. Every variant is one command, and its fields are that command's arguments.

~~~rust
use clap::{Parser, Subcommand};

#[derive(Parser)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Load { code: String, van: u32 },
    Leave,
}

fn main() {
    let cli = Cli::parse_from(["van", "load", "CL-4821", "3"]);
    match cli.command {
        Command::Load { code, van } => println!("{code} goes into van {van}"),
        Command::Leave => println!("leaving"),
    }
}
~~~

~~~text
CL-4821 goes into van 3
~~~

clap turns the variant name ~Load~ into the word ~load~. It also parses ~van~ into a ~u32~ and rejects other text, because the field has that type.

The ~match~ is where the enum pays off. Add a variant and forget its arm, and the build stops:

~~~text
error[E0004]: non-exhaustive patterns: ${'`'}Command::Unload${'`'} not covered
~~~

A command cannot be listed in the help and then do nothing because someone forgot it.

Put the matching in a function that takes the parsed command and returns the answer as a ~String~. ~main~ only prints it. Tests can then check what each command says, without reading the terminal. The finished tool calls ~Cli::parse()~ and hands ~cli.command~ to that function.

> Remember: one variant for each command, and one arm for each variant.`,
task: ['Pim needs to look up a single parcel: `parcel show CL-1`', 'Add a `Show` command and its arm in `execute`', 'Answer like `CL-1 to Berlin, 500 g, last scan: CL-1@NORTH`, with `last scan: none` before the first scan', 'For an unknown code, answer `no parcel CL-9`'],
starter: String.raw`use clap::{Parser, Subcommand};

struct Parcel {
    code: String,
    city: String,
    grams: u32,
    scans: Vec<String>,
}

#[derive(Parser)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Add { code: String, city: String, grams: u32 },
    Scan { code: String, hub: String },
    List,
}

fn execute(depot: &mut Vec<Parcel>, command: Command) -> String {
    match command {
        Command::Add { code, city, grams } => {
            let answer = format!("added {code}");
            depot.push(Parcel { code, city, grams, scans: Vec::new() });
            answer
        }
        Command::Scan { code, hub } => match depot.iter_mut().find(|p| p.code == code) {
            Some(parcel) => {
                parcel.scans.push(format!("{code}@{hub}"));
                format!("scanned {code}")
            }
            None => format!("no parcel {code}"),
        },
        Command::List => depot.iter().map(|p| p.code.as_str()).collect::<Vec<_>>().join("\n"),
    }
}

fn main() {
    let mut depot = Vec::new();
    for args in [["parcel", "add", "CL-1", "Berlin", "500"].as_slice(), &["parcel", "list"]] {
        let cli = Cli::parse_from(args);
        println!("{}", execute(&mut depot, cli.command));
    }
}
`,
tests: String.raw`fn run(depot: &mut Vec<Parcel>, words: &[&str]) -> String {
    match Cli::try_parse_from(std::iter::once("parcel").chain(words.iter().copied())) {
        Ok(cli) => execute(depot, cli.command),
        Err(error) => error.to_string(),
    }
}

fn depot() -> Vec<Parcel> {
    let mut depot = Vec::new();
    run(&mut depot, &["add", "CL-1", "Berlin", "500"]);
    run(&mut depot, &["add", "CL-2", "Bonn", "900"]);
    depot
}

#[test]
fn shows_a_parcel_without_scans() {
    assert_eq!(run(&mut depot(), &["show", "CL-2"]), "CL-2 to Bonn, 900 g, last scan: none");
}

#[test]
fn shows_the_latest_scan() {
    let mut depot = depot();
    run(&mut depot, &["scan", "CL-1", "NORTH"]);
    run(&mut depot, &["scan", "CL-1", "EAST"]);
    assert_eq!(run(&mut depot, &["show", "CL-1"]), "CL-1 to Berlin, 500 g, last scan: CL-1@EAST");
}

#[test]
fn says_when_the_code_is_unknown() {
    assert_eq!(run(&mut depot(), &["show", "CL-9"]), "no parcel CL-9");
}

#[test]
fn still_lists_the_depot() {
    assert_eq!(run(&mut depot(), &["list"]), "CL-1\nCL-2");
}`,
solution: String.raw`use clap::{Parser, Subcommand};

struct Parcel {
    code: String,
    city: String,
    grams: u32,
    scans: Vec<String>,
}

#[derive(Parser)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Add { code: String, city: String, grams: u32 },
    Scan { code: String, hub: String },
    List,
    Show { code: String },
}

fn execute(depot: &mut Vec<Parcel>, command: Command) -> String {
    match command {
        Command::Add { code, city, grams } => {
            let answer = format!("added {code}");
            depot.push(Parcel { code, city, grams, scans: Vec::new() });
            answer
        }
        Command::Scan { code, hub } => match depot.iter_mut().find(|p| p.code == code) {
            Some(parcel) => {
                parcel.scans.push(format!("{code}@{hub}"));
                format!("scanned {code}")
            }
            None => format!("no parcel {code}"),
        },
        Command::List => depot.iter().map(|p| p.code.as_str()).collect::<Vec<_>>().join("\n"),
        Command::Show { code } => match depot.iter().find(|p| p.code == code) {
            Some(p) => {
                let last = p.scans.last().map_or("none", String::as_str);
                format!("{} to {}, {} g, last scan: {last}", p.code, p.city, p.grams)
            }
            None => format!("no parcel {code}"),
        },
    }
}

fn main() {
    let mut depot = Vec::new();
    for args in [["parcel", "add", "CL-1", "Berlin", "500"].as_slice(), &["parcel", "show", "CL-1"]] {
        let cli = Cli::parse_from(args);
        println!("{}", execute(&mut depot, cli.command));
    }
}
`,
expected: 'added CL-1\nCL-1 to Berlin, 500 g, last scan: none',
hint: 'The new arm looks like the one for `Scan`, but it only reads. `last` on the scans gives an `Option`, so choose a text for `None`.',
wrong: [['p.scans.last()', 'p.scans.first()'], ['depot.iter().find(|p| p.code == code)', 'depot.iter().find(|p| !p.code.is_empty() && !code.is_empty())']],
snippets: [
{ compiles: true, stdout: 'CL-4821 goes into van 3', code: String.raw`use clap::{Parser, Subcommand};

#[derive(Parser)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Load { code: String, van: u32 },
    Leave,
}

fn main() {
    let cli = Cli::parse_from(["van", "load", "CL-4821", "3"]);
    match cli.command {
        Command::Load { code, van } => println!("{code} goes into van {van}"),
        Command::Leave => println!("leaving"),
    }
}` },
{ compiles: false, errorCode: 'E0004', code: String.raw`enum Command {
    Load,
    Leave,
    Unload,
}

fn run(command: Command) {
    match command {
        Command::Load => println!("load"),
        Command::Leave => println!("leave"),
    }
}

fn main() {
    run(Command::Unload);
}` }] },

{ id: 'check-code', bin: 'cli_11_check_code', title: 'Refuse a bad code early', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A tracking code is ~CL-~ or ~LOC-~ followed by digits. So far any word is accepted, so a slip such as ~4821~ ends up in the file. The best place to stop it is where the text enters the program.

clap can run your own function on an argument. It receives the text and returns the value, or a message:

~~~rust
use clap::Parser;

#[derive(Parser)]
struct Cli {
    #[arg(value_parser = parse_bay)]
    bay: u8,
}

fn parse_bay(text: &str) -> Result<u8, String> {
    match text.parse() {
        Ok(bay @ 1..=12) => Ok(bay),
        _ => Err(String::from("bays run from 1 to 12")),
    }
}

fn main() {
    let error = Cli::try_parse_from(["load", "40"]).err().unwrap();
    println!("exit code {}\n{error}", error.exit_code());
}
~~~

~~~text
exit code 2
error: invalid value '40' for '<BAY>': bays run from 1 to 12

For more information, try '--help'.
~~~

You write the rule, and clap adds the argument name and the hint. With ~Cli::parse()~, the message is printed and the program exits with code 2.

A check is worth more when the type remembers it. A **newtype** such as ~struct TrackingCode(String)~ wraps the text. Put it in a module and keep its field private, and only that module can build one. Any function that takes a ~TrackingCode~ can then trust it, without checking again. clap also needs the value to be ~Clone~.

> Remember: check input once, at the edge, and turn it into a type that proves it.`,
task: ['Make `parcel` refuse a tracking code such as `4821` or `CL-`', 'Finish `parse_code`: accept `CL-` or `LOC-` followed by one or more ASCII digits', 'Make `code` a `TrackingCode` that clap builds with `parse_code`'],
starter: String.raw`use clap::Parser;
use code::{TrackingCode, parse_code};

mod code {
    #[derive(Clone, Debug)]
    pub struct TrackingCode(String);

    impl TrackingCode {
        pub fn as_str(&self) -> &str {
            &self.0
        }
    }

    pub fn parse_code(text: &str) -> Result<TrackingCode, String> {
        Ok(TrackingCode(text.to_string()))
    }
}

#[derive(Parser)]
struct Cli {
    code: String,
}

fn main() {
    match Cli::try_parse_from(["parcel", "4821"]) {
        Ok(cli) => println!("looking up {}", cli.code.as_str()),
        Err(error) => println!("{error}"),
    }
}
`,
tests: String.raw`fn read(text: &str) -> Option<String> {
    Cli::try_parse_from(["parcel", text]).ok().map(|cli| cli.code.as_str().to_string())
}

#[test]
fn accepts_both_kinds_of_code() {
    assert_eq!(read("CL-4821").as_deref(), Some("CL-4821"));
    assert_eq!(read("LOC-17").as_deref(), Some("LOC-17"));
}

#[test]
fn needs_a_known_prefix() {
    assert_eq!(read("4821"), None);
    assert_eq!(read("XX-4821"), None);
}

#[test]
fn needs_digits_after_the_prefix() {
    assert_eq!(read("CL-"), None);
    assert_eq!(read("CL-48a1"), None);
    assert_eq!(read("CL-٤٨"), None);
}

#[test]
fn says_what_a_code_looks_like() {
    let message = parse_code("4821").err().unwrap();
    assert_eq!(message, "a code is CL- or LOC- followed by digits");
}`,
solution: String.raw`use clap::Parser;
use code::{TrackingCode, parse_code};

mod code {
    #[derive(Clone, Debug)]
    pub struct TrackingCode(String);

    impl TrackingCode {
        pub fn as_str(&self) -> &str {
            &self.0
        }
    }

    pub fn parse_code(text: &str) -> Result<TrackingCode, String> {
        let digits = text.strip_prefix("CL-").or_else(|| text.strip_prefix("LOC-"));
        match digits {
            Some(d) if !d.is_empty() && d.bytes().all(|b| b.is_ascii_digit()) => {
                Ok(TrackingCode(text.to_string()))
            }
            _ => Err(String::from("a code is CL- or LOC- followed by digits")),
        }
    }
}

#[derive(Parser)]
struct Cli {
    #[arg(value_parser = parse_code)]
    code: TrackingCode,
}

fn main() {
    match Cli::try_parse_from(["parcel", "4821"]) {
        Ok(cli) => println!("looking up {}", cli.code.as_str()),
        Err(error) => println!("{error}"),
    }
}
`,
hint: '`strip_prefix` returns what follows the prefix, or `None`. Think about what `all` answers when there is nothing left to check.',
wrong: [['!d.is_empty() && ', ''], ['d.bytes().all(|b| b.is_ascii_digit())', 'd.bytes().any(|b| b.is_ascii_digit())'], ['text.strip_prefix("CL-").or_else(|| text.strip_prefix("LOC-"))', 'text.split_once(\'-\').map(|(_, rest)| rest)']],
snippets: [
{ compiles: true, stdout: 'exit code 2\nerror: invalid value \'40\' for \'<BAY>\': bays run from 1 to 12\n\nFor more information, try \'--help\'.\n', code: String.raw`use clap::Parser;

#[derive(Parser)]
struct Cli {
    #[arg(value_parser = parse_bay)]
    bay: u8,
}

fn parse_bay(text: &str) -> Result<u8, String> {
    match text.parse() {
        Ok(bay @ 1..=12) => Ok(bay),
        _ => Err(String::from("bays run from 1 to 12")),
    }
}

fn main() {
    let error = Cli::try_parse_from(["load", "40"]).err().unwrap();
    println!("exit code {}\n{error}", error.exit_code());
}` }] },

{ id: 'one-error', bin: 'cli_12_one_error', title: 'One type for every failure', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`The tool can fail because a parcel is missing, a code is taken, the disk refuses, or the file is damaged. One error enum holds all of these, so every function can return the same type and use ~?~.

You have written such a type by hand. For each variant that wraps another error, it took this much:

~~~rust
use std::fmt;
use std::io;

#[derive(Debug)]
enum LabelError {
    Printer(io::Error),
}

impl fmt::Display for LabelError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            LabelError::Printer(error) => write!(f, "printer: {error}"),
        }
    }
}

impl std::error::Error for LabelError {}

impl From<io::Error> for LabelError {
    fn from(error: io::Error) -> Self {
        LabelError::Printer(error)
    }
}
~~~

The **thiserror** crate writes those three blocks from attributes:

~~~rust
use std::io;
use thiserror::Error;

#[derive(Debug, Error)]
enum LabelError {
    #[error("printer: {0}")]
    Printer(#[from] io::Error),
}
~~~

~#[error("...")]~ is the ~Display~ message, and ~{0}~ is the first field of the variant. ~#[from]~ writes the ~From~ conversion, and also records the wrapped error as the source of this one. Code that receives your error can then ask ~source()~ what caused it.

Leave out ~#[from]~ and the enum still compiles. The first ~?~ that meets an ~io::Error~ does not:

~~~text
error[E0277]: ${'`'}?${'`'} couldn't convert the error to ${'`'}LabelError${'`'}
~~~

The message means that no ~From~ leads from the error you have to the error your function returns. Each source type can have ~#[from]~ on only one variant, because ~?~ must know which variant to build.`,
task: ['The build fails, because `?` cannot turn the two library errors into `AppError`', 'Fix the conversions', 'Set the four messages: `no parcel CL-9`, `parcel CL-1 already exists`, `file problem: ...` and `bad parcel file: ...`, where `...` is the wrapped error'],
starterError: 'E0277',
starter: String.raw`use std::{fs, io, path::Path};
use thiserror::Error;

#[derive(Debug, Error)]
enum AppError {
    #[error("not written yet")]
    NotFound(String),
    #[error("not written yet")]
    Duplicate(String),
    #[error("not written yet")]
    File(io::Error),
    #[error("not written yet")]
    Format(serde_json::Error),
}

fn load(path: &Path) -> Result<Vec<String>, AppError> {
    let text = fs::read_to_string(path)?;
    Ok(serde_json::from_str(&text)?)
}

fn add(codes: &mut Vec<String>, code: &str) -> Result<(), AppError> {
    if codes.iter().any(|c| c == code) {
        return Err(AppError::Duplicate(code.to_string()));
    }
    codes.push(code.to_string());
    Ok(())
}

fn remove(codes: &mut Vec<String>, code: &str) -> Result<(), AppError> {
    let Some(at) = codes.iter().position(|c| c == code) else {
        return Err(AppError::NotFound(code.to_string()));
    };
    codes.remove(at);
    Ok(())
}

fn main() {
    let mut codes = load(&std::env::temp_dir().join("cli_12_main.json")).unwrap_or_default();
    for result in [add(&mut codes, "CL-1"), add(&mut codes, "CL-1"), remove(&mut codes, "CL-9")] {
        if let Err(error) = result {
            println!("{error}");
        }
    }
}
`,
tests: String.raw`fn temp(name: &str) -> std::path::PathBuf {
    std::env::temp_dir().join(format!("cli_12_{name}.json"))
}

#[test]
fn names_the_missing_parcel() {
    let error = remove(&mut Vec::new(), "CL-9").unwrap_err();
    assert_eq!(error.to_string(), "no parcel CL-9");
}

#[test]
fn names_the_duplicate() {
    let mut codes = vec![String::from("CL-1")];
    let error = add(&mut codes, "CL-1").unwrap_err();
    assert_eq!(error.to_string(), "parcel CL-1 already exists");
}

#[test]
fn keeps_the_file_error() {
    let error = load(&temp("never_written")).unwrap_err();
    assert!(matches!(error, AppError::File(_)), "{error:?}");
    let cause = fs::read_to_string(temp("never_written")).unwrap_err();
    assert_eq!(error.to_string(), format!("file problem: {cause}"));
}

#[test]
fn keeps_the_json_error() {
    let path = temp("damaged");
    fs::write(&path, "[").unwrap();
    let error = load(&path).unwrap_err();
    assert!(matches!(error, AppError::Format(_)), "{error:?}");
    assert!(error.to_string().starts_with("bad parcel file: EOF"), "{error}");
}`,
solution: String.raw`use std::{fs, io, path::Path};
use thiserror::Error;

#[derive(Debug, Error)]
enum AppError {
    #[error("no parcel {0}")]
    NotFound(String),
    #[error("parcel {0} already exists")]
    Duplicate(String),
    #[error("file problem: {0}")]
    File(#[from] io::Error),
    #[error("bad parcel file: {0}")]
    Format(#[from] serde_json::Error),
}

fn load(path: &Path) -> Result<Vec<String>, AppError> {
    let text = fs::read_to_string(path)?;
    Ok(serde_json::from_str(&text)?)
}

fn add(codes: &mut Vec<String>, code: &str) -> Result<(), AppError> {
    if codes.iter().any(|c| c == code) {
        return Err(AppError::Duplicate(code.to_string()));
    }
    codes.push(code.to_string());
    Ok(())
}

fn remove(codes: &mut Vec<String>, code: &str) -> Result<(), AppError> {
    let Some(at) = codes.iter().position(|c| c == code) else {
        return Err(AppError::NotFound(code.to_string()));
    };
    codes.remove(at);
    Ok(())
}

fn main() {
    let mut codes = load(&std::env::temp_dir().join("cli_12_main.json")).unwrap_or_default();
    for result in [add(&mut codes, "CL-1"), add(&mut codes, "CL-1"), remove(&mut codes, "CL-9")] {
        if let Err(error) = result {
            println!("{error}");
        }
    }
}
`,
expected: 'parcel CL-1 already exists\nno parcel CL-9',
hint: 'One attribute on the wrapped field gives you each conversion. A message can show the first field with `{0}`.',
wrong: [['"no parcel {0}"', '"no parcel"'], ['"file problem: {0}"', '"file problem"'], ['"bad parcel file: {0}"', '"file problem: {0}"']],
snippets: [
{ compiles: true, stdout: 'printer: no paper', code: String.raw`use std::fmt;
use std::io;

#[derive(Debug)]
enum LabelError {
    Printer(io::Error),
}

impl fmt::Display for LabelError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            LabelError::Printer(error) => write!(f, "printer: {error}"),
        }
    }
}

impl std::error::Error for LabelError {}

impl From<io::Error> for LabelError {
    fn from(error: io::Error) -> Self {
        LabelError::Printer(error)
    }
}

fn main() {
    println!("{}", LabelError::from(io::Error::other("no paper")));
}` },
{ compiles: true, stdout: 'printer: no paper\ntrue', code: String.raw`use std::error::Error;
use std::io;
use thiserror::Error;

#[derive(Debug, Error)]
enum LabelError {
    #[error("printer: {0}")]
    Printer(#[from] io::Error),
}

fn main() {
    let error = LabelError::from(io::Error::other("no paper"));
    println!("{error}");
    println!("{}", error.source().is_some());
}` },
{ compiles: false, errorCode: 'E0277', stderr: "`?` couldn't convert the error to `LabelError`", code: String.raw`use std::io;
use thiserror::Error;

#[derive(Debug, Error)]
enum LabelError {
    #[error("printer: {0}")]
    Printer(io::Error),
}

fn print() -> Result<(), LabelError> {
    std::fs::read_to_string("label.txt")?;
    Ok(())
}

fn main() {
    println!("{}", print().is_ok());
}` }] },

{ id: 'exit-codes', bin: 'cli_13_exit_codes', title: 'What a script needs to know', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`Idris wants a nightly script that calls your tool. A script cannot read a sentence and judge whether it is good news. It looks at two things: where the text went, and the exit code.

- Results go to **stdout**, with ~println!~. A script can save them or pass them to another program.
- Messages about problems go to **stderr**, with ~eprintln!~. They stay on the screen and do not mix into the saved results.
- The exit code is ~0~ for success and anything else for failure. clap uses ~2~ when the arguments are wrong.

To choose the code, return ~ExitCode~ from ~main~:

~~~rust
use std::process::ExitCode;

fn main() -> ExitCode {
    match "12".parse::<u32>() {
        Ok(number) => {
            println!("{number}");
            ExitCode::SUCCESS
        }
        Err(error) => {
            eprintln!("bad number: {error}");
            ExitCode::FAILURE
        }
    }
}
~~~

~main~ may also return a ~Result~. On ~Err~, Rust prints ~Error:~ and then the error in its ~Debug~ form to stderr, and exits with a failure code. ~Debug~ is meant for programmers, so your ~#[error]~ message is not used. It is fine for a small experiment, and poor for a tool that Mara runs.

~std::process::exit~ ends the program on the spot, from any depth. No destructors run, so a value that saves or flushes something in ~Drop~ never gets to do it. Return the error up to ~main~ instead, and let ~main~ decide the code after everything else has been dropped.

> Remember: stdout for results, stderr for complaints, and the exit code for the verdict.`,
question: 'This program ends with the error. What appears on stderr?',
code: String.raw`#[derive(Debug, Error)]
enum AppError {
    #[error("no parcel {0}")]
    NotFound(String),
}

fn main() -> Result<(), AppError> {
    Err(AppError::NotFound(String::from("CL-9")))
}`,
options: ['`no parcel CL-9`', '`Error: no parcel CL-9`', '`Error: NotFound("CL-9")`', 'Nothing, because `main` returned normally'],
answer: 2,
explain: 'A `Result` returned from `main` is printed in its `Debug` form, after `Error: `. The exit code reports a failure, but the message from `#[error]` is never shown. Match in `main` and use `eprintln!` with `{error}` to show it.',
why: ['That is the `Display` form, which `main` does not use for a returned error.', 'The prefix is right, but the value is printed with `Debug`, not with `Display`.', null, 'An `Err` from `main` is a failure, and Rust reports it.'],
more: [{
question: 'What does this program print on stdout?',
code: String.raw`struct Saver;

impl Drop for Saver {
    fn drop(&mut self) {
        println!("saved");
    }
}

fn finish() {
    println!("done");
    std::process::exit(1);
}

fn main() {
    let _saver = Saver;
    finish();
}`,
options: ['`done` and then `saved`', '`saved` and then `done`', 'Only `done`'],
answer: 2,
explain: '`process::exit` ends the program inside `finish`. The destructors of values that are still alive do not run, so `saved` is never printed.',
why: ['`saved` would appear if `finish` returned and `_saver` went out of scope at the end of `main`.', 'The destructor cannot run before `finish` is called, because `_saver` is still alive then.', null],
}],
snippets: [
{ compiles: true, stdout: '12', code: String.raw`use std::process::ExitCode;

fn main() -> ExitCode {
    match "12".parse::<u32>() {
        Ok(number) => {
            println!("{number}");
            ExitCode::SUCCESS
        }
        Err(error) => {
            eprintln!("bad number: {error}");
            ExitCode::FAILURE
        }
    }
}` },
{ compiles: true, panics: 'Error: NotFound("CL-9")', code: String.raw`use thiserror::Error;

#[derive(Debug, Error)]
enum AppError {
    #[error("no parcel {0}")]
    NotFound(String),
}

fn main() -> Result<(), AppError> {
    Err(AppError::NotFound(String::from("CL-9")))
}` },
{ compiles: true, stdout: 'done', code: String.raw`struct Saver;

impl Drop for Saver {
    fn drop(&mut self) {
        println!("saved");
    }
}

fn finish() {
    println!("done");
    std::process::exit(1);
}

fn main() {
    let _saver = Saver;
    finish();
}` }] },

{ id: 'whole-tool', bin: 'cli_14_whole_tool', title: 'Test the whole tool', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Each part works on its own. What Mara runs is all of them together: read the arguments, load the file, change the depot, save it and print. To test that, a test must be able to choose the arguments, point at its own file and read what was printed.

A function gets that freedom when both ends come from outside. ~run~ takes the arguments as a parameter and writes to whatever implements ~Write~. In the finished tool that is the terminal. In a test it is a ~Vec<u8>~, which implements ~Write~ and keeps the bytes:

~~~rust
use std::io::{self, Write};

fn greet(name: &str, out: &mut impl Write) -> io::Result<()> {
    writeln!(out, "hello {name}")
}

fn main() -> io::Result<()> {
    let mut captured = Vec::new();
    greet("Mara", &mut captured)?;
    println!("{:?}", String::from_utf8_lossy(&captured));
    greet("Mara", &mut io::stdout())
}
~~~

~~~text
"hello Mara\n"
hello Mara
~~~

~run~ returns ~Result<(), AppError>~, and clap's error joins the enum with ~#[from]~. ~#[error(transparent)]~ passes its message through unchanged. ~main~ is left with three outcomes: success, a usage error that clap prints itself, and every other failure on stderr. In the finished tool, ~main~ passes ~std::env::args_os()~ to ~run~.

This version is trimmed to keep it short. It saves with ~fs::write~, accepts any text as a code and lets you add a code twice. In your own copy, use the safe save, ~parse_code~ and a ~Duplicate~ variant.

> Remember: pass in what a program reads and writes, and you can test all of it.`,
task: ['`parcel scan CL-1 NORTH` runs, says nothing and changes nothing', 'Finish the `Scan` arm of `run`: add `CL-1@NORTH` to the scans, save the file and write `scanned CL-1` to `out`', 'For an unknown code, return `AppError::NotFound`'],
starter: String.raw`use clap::{Parser, Subcommand};
use serde::{Deserialize, Serialize};
use std::io::{self, Write};
use std::{ffi::OsString, fs, path::PathBuf, process::ExitCode};

#[derive(Debug, thiserror::Error)]
enum AppError {
    #[error("no parcel {0}")]
    NotFound(String),
    #[error("file problem: {0}")]
    File(#[from] io::Error),
    #[error("bad parcel file: {0}")]
    Format(#[from] serde_json::Error),
    #[error(transparent)]
    Usage(#[from] clap::Error),
}

#[derive(Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    scans: Vec<String>,
}

#[derive(Parser)]
struct Cli {
    #[arg(long, default_value = "parcels.json")]
    file: PathBuf,
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Add { code: String, city: String },
    Scan { code: String, hub: String },
    Show { code: String },
}

fn run<A>(args: A, out: &mut impl Write) -> Result<(), AppError>
where
    A: IntoIterator,
    A::Item: Into<OsString> + Clone,
{
    let cli = Cli::try_parse_from(args)?;
    let mut parcels: Vec<Parcel> = match fs::read_to_string(&cli.file) {
        Ok(text) => serde_json::from_str(&text)?,
        Err(error) if error.kind() == io::ErrorKind::NotFound => Vec::new(),
        Err(error) => return Err(error.into()),
    };
    match cli.command {
        Command::Add { code, city } => {
            writeln!(out, "added {code}")?;
            parcels.push(Parcel { code, city, scans: Vec::new() });
            fs::write(&cli.file, serde_json::to_string_pretty(&parcels)?)?;
        }
        Command::Scan { code, hub } => {}
        Command::Show { code } => {
            let Some(p) = parcels.iter().find(|p| p.code == code) else {
                return Err(AppError::NotFound(code));
            };
            writeln!(out, "{} to {}, scans: {}", p.code, p.city, p.scans.join(" "))?;
        }
    }
    Ok(())
}

fn main() -> ExitCode {
    let file = std::env::temp_dir().join("parcels_whole_tool.json");
    let args = ["parcel".into(), "--file".into(), file.into_os_string()];
    let args = args.into_iter().chain(["add".into(), "CL-1".into(), "Berlin".into()]);
    match run(args, &mut io::stdout()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(AppError::Usage(error)) => error.exit(),
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}
`,
tests: String.raw`fn temp(name: &str) -> PathBuf {
    let path = std::env::temp_dir().join(format!("cli_14_{name}.json"));
    let _ = fs::remove_file(&path);
    path
}

fn call(file: &PathBuf, words: &[&str]) -> Result<String, AppError> {
    let mut args: Vec<OsString> = vec!["parcel".into(), "--file".into(), file.into()];
    args.extend(words.iter().map(OsString::from));
    let mut out = Vec::new();
    run(args, &mut out)?;
    Ok(String::from_utf8(out).unwrap())
}

#[test]
fn adds_scans_and_shows() {
    let file = temp("flow");
    assert_eq!(call(&file, &["add", "CL-1", "Berlin"]).unwrap(), "added CL-1\n");
    assert_eq!(call(&file, &["scan", "CL-1", "NORTH"]).unwrap(), "scanned CL-1\n");
    call(&file, &["scan", "CL-1", "EAST"]).unwrap();
    let shown = call(&file, &["show", "CL-1"]).unwrap();
    assert_eq!(shown, "CL-1 to Berlin, scans: CL-1@NORTH CL-1@EAST\n");
}

#[test]
fn refuses_to_scan_an_unknown_parcel() {
    let file = temp("unknown");
    call(&file, &["add", "CL-1", "Berlin"]).unwrap();
    let error = call(&file, &["scan", "CL-9", "NORTH"]).unwrap_err();
    assert_eq!(error.to_string(), "no parcel CL-9");
}

#[test]
fn prints_nothing_when_it_fails() {
    let file = temp("silent");
    let mut out = Vec::new();
    let args = [OsString::from("parcel"), "--file".into(), file.into(), "scan".into(), "CL-9".into(), "NORTH".into()];
    assert!(run(args, &mut out).is_err());
    assert!(out.is_empty());
}`,
solution: String.raw`use clap::{Parser, Subcommand};
use serde::{Deserialize, Serialize};
use std::io::{self, Write};
use std::{ffi::OsString, fs, path::PathBuf, process::ExitCode};

#[derive(Debug, thiserror::Error)]
enum AppError {
    #[error("no parcel {0}")]
    NotFound(String),
    #[error("file problem: {0}")]
    File(#[from] io::Error),
    #[error("bad parcel file: {0}")]
    Format(#[from] serde_json::Error),
    #[error(transparent)]
    Usage(#[from] clap::Error),
}

#[derive(Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    scans: Vec<String>,
}

#[derive(Parser)]
struct Cli {
    #[arg(long, default_value = "parcels.json")]
    file: PathBuf,
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Add { code: String, city: String },
    Scan { code: String, hub: String },
    Show { code: String },
}

fn run<A>(args: A, out: &mut impl Write) -> Result<(), AppError>
where
    A: IntoIterator,
    A::Item: Into<OsString> + Clone,
{
    let cli = Cli::try_parse_from(args)?;
    let mut parcels: Vec<Parcel> = match fs::read_to_string(&cli.file) {
        Ok(text) => serde_json::from_str(&text)?,
        Err(error) if error.kind() == io::ErrorKind::NotFound => Vec::new(),
        Err(error) => return Err(error.into()),
    };
    match cli.command {
        Command::Add { code, city } => {
            writeln!(out, "added {code}")?;
            parcels.push(Parcel { code, city, scans: Vec::new() });
            fs::write(&cli.file, serde_json::to_string_pretty(&parcels)?)?;
        }
        Command::Scan { code, hub } => {
            let Some(parcel) = parcels.iter_mut().find(|p| p.code == code) else {
                return Err(AppError::NotFound(code));
            };
            parcel.scans.push(format!("{code}@{hub}"));
            fs::write(&cli.file, serde_json::to_string_pretty(&parcels)?)?;
            writeln!(out, "scanned {code}")?;
        }
        Command::Show { code } => {
            let Some(p) = parcels.iter().find(|p| p.code == code) else {
                return Err(AppError::NotFound(code));
            };
            writeln!(out, "{} to {}, scans: {}", p.code, p.city, p.scans.join(" "))?;
        }
    }
    Ok(())
}

fn main() -> ExitCode {
    let file = std::env::temp_dir().join("parcels_whole_tool.json");
    let args = ["parcel".into(), "--file".into(), file.into_os_string()];
    let args = args.into_iter().chain(["add".into(), "CL-1".into(), "Berlin".into()]);
    match run(args, &mut io::stdout()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(AppError::Usage(error)) => error.exit(),
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}
`,
expected: 'added CL-1',
extra: ['Make it your own tool: run `cargo new parcel`, add clap, serde, serde_json and thiserror as in `projects/parcel-cli/Cargo.toml` and paste your code into `src/main.rs`.', 'In `main`, pass `std::env::args_os()` to `run`. Then try `cargo run -- add CL-1 Berlin` and `cargo run -- show CL-9`.'],
hint: 'The arm for `Show` finds a parcel to read it. You need `iter_mut` to change one, and the arm for `Add` shows how to save.',
wrong: [['            fs::write(&cli.file, serde_json::to_string_pretty(&parcels)?)?;\n            writeln!(out, "scanned {code}")?;', '            writeln!(out, "scanned {code}")?;'], ['let Some(parcel) = parcels.iter_mut().find(|p| p.code == code) else {\n                return Err(AppError::NotFound(code));\n            };\n            parcel.scans.push(format!("{code}@{hub}"));', 'if let Some(parcel) = parcels.iter_mut().find(|p| p.code == code) {\n                parcel.scans.push(format!("{code}@{hub}"));\n            }'], ['writeln!(out, "scanned {code}")?;', 'println!("scanned {code}");']],
snippets: [
{ compiles: true, stdout: '"hello Mara\\n"\nhello Mara', code: String.raw`use std::io::{self, Write};

fn greet(name: &str, out: &mut impl Write) -> io::Result<()> {
    writeln!(out, "hello {name}")
}

fn main() -> io::Result<()> {
    let mut captured = Vec::new();
    greet("Mara", &mut captured)?;
    println!("{:?}", String::from_utf8_lossy(&captured));
    greet("Mara", &mut io::stdout())
}` }] }

],
challenges: [

{ id: 'search', bin: 'cli_15_search', title: 'Search the depot', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Mara needs to pick the parcels for a van. Write ~search(parcels, filter)~, which returns references to the matching parcels.

A parcel matches when it passes **every** filter that is set. A filter that is ~None~ lets everything through.

- ~city~ matches the whole name, ignoring ASCII case.
- ~min_grams~ and ~max_grams~ are inclusive limits.
- ~status~ must be equal, including the courier or locker number.

Return the heaviest parcel first. Parcels of equal weight are ordered by code, from ~CL-1~ towards ~CL-9~.

For example, ~city: Some("berlin")~ with ~min_grams: Some(500)~ finds a 900 g parcel for ~Berlin~, and skips a 900 g parcel for ~Bonn~.`,
starter: String.raw`#[derive(Debug, Clone, PartialEq)]
enum Status {
    Received,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
}

struct Parcel {
    code: String,
    city: String,
    grams: u32,
    status: Status,
}

#[derive(Default)]
struct Filter {
    city: Option<String>,
    min_grams: Option<u32>,
    max_grams: Option<u32>,
    status: Option<Status>,
}

fn search<'a>(parcels: &'a [Parcel], filter: &Filter) -> Vec<&'a Parcel> {
    todo!()
}

fn main() {
    let parcels = [
        Parcel { code: "CL-1".into(), city: "Berlin".into(), grams: 900, status: Status::Received },
        Parcel { code: "CL-2".into(), city: "Bonn".into(), grams: 300, status: Status::InLocker { locker: 4 } },
        Parcel { code: "CL-3".into(), city: "Berlin".into(), grams: 1500, status: Status::OutForDelivery { courier: 7 } },
    ];
    let filter = Filter { city: Some("berlin".into()), ..Filter::default() };
    for parcel in search(&parcels, &filter) {
        println!("{} {} g {:?}", parcel.code, parcel.grams, parcel.status);
    }
}
`,
tests: String.raw`fn parcel(code: &str, city: &str, grams: u32, status: Status) -> Parcel {
    Parcel { code: code.into(), city: city.into(), grams, status }
}

fn depot() -> Vec<Parcel> {
    vec![
        parcel("CL-4", "Bonn", 900, Status::Received),
        parcel("CL-2", "Berlin", 900, Status::OutForDelivery { courier: 7 }),
        parcel("CL-1", "BERLIN", 200, Status::Received),
        parcel("CL-3", "Berlin", 900, Status::OutForDelivery { courier: 8 }),
        parcel("CL-5", "Berlingen", 1500, Status::InLocker { locker: 2 }),
    ]
}

fn codes(filter: Filter) -> Vec<String> {
    search(&depot(), &filter).iter().map(|p| p.code.clone()).collect()
}

#[test]
fn an_empty_filter_sorts_everything() {
    assert_eq!(codes(Filter::default()), ["CL-5", "CL-2", "CL-3", "CL-4", "CL-1"]);
}

#[test]
fn matches_the_whole_city_in_any_case() {
    let filter = Filter { city: Some("berlin".into()), ..Filter::default() };
    assert_eq!(codes(filter), ["CL-2", "CL-3", "CL-1"]);
}

#[test]
fn includes_the_lower_limit() {
    let filter = Filter { min_grams: Some(900), ..Filter::default() };
    assert_eq!(codes(filter), ["CL-5", "CL-2", "CL-3", "CL-4"]);
}

#[test]
fn includes_the_upper_limit() {
    let filter = Filter { max_grams: Some(900), ..Filter::default() };
    assert_eq!(codes(filter), ["CL-2", "CL-3", "CL-4", "CL-1"]);
}

#[test]
fn compares_the_whole_status() {
    let filter = Filter { status: Some(Status::OutForDelivery { courier: 7 }), ..Filter::default() };
    assert_eq!(codes(filter), ["CL-2"]);
}

#[test]
fn combines_all_the_filters() {
    let filter = Filter {
        city: Some("Berlin".into()),
        min_grams: Some(500),
        max_grams: Some(1000),
        status: Some(Status::OutForDelivery { courier: 8 }),
    };
    assert_eq!(codes(filter), ["CL-3"]);
}

#[test]
fn finds_nothing_when_the_limits_cross() {
    let filter = Filter { min_grams: Some(1000), max_grams: Some(100), ..Filter::default() };
    assert!(codes(filter).is_empty());
}`,
solution: String.raw`#[derive(Debug, Clone, PartialEq)]
enum Status {
    Received,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
}

struct Parcel {
    code: String,
    city: String,
    grams: u32,
    status: Status,
}

#[derive(Default)]
struct Filter {
    city: Option<String>,
    min_grams: Option<u32>,
    max_grams: Option<u32>,
    status: Option<Status>,
}

fn search<'a>(parcels: &'a [Parcel], filter: &Filter) -> Vec<&'a Parcel> {
    let mut found: Vec<&Parcel> = parcels
        .iter()
        .filter(|p| filter.city.as_ref().is_none_or(|c| p.city.eq_ignore_ascii_case(c)))
        .filter(|p| filter.min_grams.is_none_or(|min| p.grams >= min))
        .filter(|p| filter.max_grams.is_none_or(|max| p.grams <= max))
        .filter(|p| filter.status.as_ref().is_none_or(|s| &p.status == s))
        .collect();
    found.sort_by(|a, b| b.grams.cmp(&a.grams).then_with(|| a.code.cmp(&b.code)));
    found
}

fn main() {
    let parcels = [
        Parcel { code: "CL-1".into(), city: "Berlin".into(), grams: 900, status: Status::Received },
        Parcel { code: "CL-2".into(), city: "Bonn".into(), grams: 300, status: Status::InLocker { locker: 4 } },
        Parcel { code: "CL-3".into(), city: "Berlin".into(), grams: 1500, status: Status::OutForDelivery { courier: 7 } },
    ];
    let filter = Filter { city: Some("berlin".into()), ..Filter::default() };
    for parcel in search(&parcels, &filter) {
        println!("{} {} g {:?}", parcel.code, parcel.grams, parcel.status);
    }
}
`,
expected: 'CL-3 1500 g OutForDelivery { courier: 7 }\nCL-1 900 g Received',
hint: 'Each filter is its own condition: it passes when the option is `None` or the parcel fits the value. For the order, compare weights from `b` to `a`, and use `then_with` for the codes.',
wrong: [['b.grams.cmp(&a.grams).then_with(|| a.code.cmp(&b.code))', 'b.grams.cmp(&a.grams)'], ['p.city.eq_ignore_ascii_case(c)', '&p.city == c'], ['p.grams >= min', 'p.grams > min']] },

{ id: 'import', bin: 'cli_16_import', title: 'Import a manifest', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`A shop sends Mara a CSV manifest with the header ~code,city,grams~. Write ~import(text)~, which returns the good parcels and a list of problems. A bad row must not stop the import.

Each problem reads ~line N: message~, where ~N~ is the line of the file and the header is line 1. A row is a problem when:

- the csv crate cannot read it, or cannot turn it into a ~Parcel~ (any message)
- ~valid_code~ rejects its code (~bad code XX-1~)
- an earlier good row used its code (~duplicate code CL-1~)

Lines end with ~\n~, and there are no blank lines. A quoted field may contain commas or line breaks, so do not count rows yourself. Ask for ~position()~ on a ~StringRecord~ or on a ~csv::Error~. ~Reader::records~ yields the rows, and ~record.deserialize(Some(&headers))~ builds a value.`,
starter: String.raw`use serde::Deserialize;

#[derive(Debug, PartialEq, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn valid_code(code: &str) -> bool {
    let digits = code.strip_prefix("CL-").or_else(|| code.strip_prefix("LOC-"));
    digits.is_some_and(|d| !d.is_empty() && d.bytes().all(|b| b.is_ascii_digit()))
}

fn import(text: &str) -> (Vec<Parcel>, Vec<String>) {
    todo!()
}

fn main() {
    let (parcels, problems) = import("code,city,grams\nCL-1,Berlin,500\nCL-2,Bonn,heavy\n");
    println!("{} imported", parcels.len());
    for problem in problems {
        println!("{problem}");
    }
}
`,
tests: String.raw`fn run(rows: &str) -> (Vec<Parcel>, Vec<String>) {
    import(&format!("code,city,grams\n{rows}"))
}

fn codes(parcels: &[Parcel]) -> Vec<&str> {
    parcels.iter().map(|p| p.code.as_str()).collect()
}

fn starts(problem: &str, line: &str) -> bool {
    problem.starts_with(line) && problem.len() > line.len()
}

#[test]
fn reads_good_rows() {
    let (parcels, problems) = run("CL-1,Berlin,500\nLOC-2,Bonn,70\n");
    assert_eq!(parcels[0], Parcel { code: "CL-1".into(), city: "Berlin".into(), grams: 500 });
    assert_eq!(codes(&parcels), ["CL-1", "LOC-2"]);
    assert!(problems.is_empty(), "{problems:?}");
}

#[test]
fn keeps_going_after_a_bad_weight() {
    let (parcels, problems) = run("CL-1,Berlin,heavy\nCL-2,Bonn,70\n");
    assert_eq!(codes(&parcels), ["CL-2"]);
    assert_eq!(problems.len(), 1);
    assert!(starts(&problems[0], "line 2: "), "{problems:?}");
}

#[test]
fn reports_a_wrong_number_of_columns() {
    let (parcels, problems) = run("CL-1,Berlin,5\nCL-2,Bonn\nCL-3,Bonn,5,extra\nCL-4,Bonn,5\n");
    assert_eq!(codes(&parcels), ["CL-1", "CL-4"]);
    assert_eq!(problems.len(), 2);
    assert!(starts(&problems[0], "line 3: "), "{problems:?}");
    assert!(starts(&problems[1], "line 4: "), "{problems:?}");
}

#[test]
fn reports_a_bad_code() {
    let (parcels, problems) = run("XX-1,Berlin,5\n");
    assert!(parcels.is_empty());
    assert_eq!(problems, ["line 2: bad code XX-1"]);
}

#[test]
fn keeps_the_first_of_two_equal_codes() {
    let (parcels, problems) = run("CL-1,Berlin,5\nCL-1,Bonn,9\n");
    assert_eq!(parcels.len(), 1);
    assert_eq!(parcels[0].city, "Berlin");
    assert_eq!(problems, ["line 3: duplicate code CL-1"]);
}

#[test]
fn a_bad_row_does_not_claim_its_code() {
    let (parcels, problems) = run("CL-1,Berlin,heavy\nCL-1,Berlin,5\n");
    assert_eq!(codes(&parcels), ["CL-1"]);
    assert_eq!(problems.len(), 1);
}

#[test]
fn reads_a_quoted_city() {
    let (parcels, problems) = run("CL-1,\"Frankfurt, Oder\",5\n");
    assert_eq!(parcels[0].city, "Frankfurt, Oder");
    assert!(problems.is_empty(), "{problems:?}");
}

#[test]
fn counts_the_lines_inside_quotes() {
    let (_, problems) = run("CL-1,\"Halle\nSaale\",5\nbad,Bonn,5\n");
    assert_eq!(problems, ["line 4: bad code bad"]);
}

#[test]
fn accepts_a_header_alone() {
    let (parcels, problems) = run("");
    assert!(parcels.is_empty());
    assert!(problems.is_empty());
}`,
solution: String.raw`use serde::Deserialize;

#[derive(Debug, PartialEq, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn valid_code(code: &str) -> bool {
    let digits = code.strip_prefix("CL-").or_else(|| code.strip_prefix("LOC-"));
    digits.is_some_and(|d| !d.is_empty() && d.bytes().all(|b| b.is_ascii_digit()))
}

fn read_row(record: &csv::StringRecord, headers: &csv::StringRecord, seen: &[Parcel]) -> Result<Parcel, String> {
    let parcel: Parcel = record.deserialize(Some(headers)).map_err(|e| e.to_string())?;
    if !valid_code(&parcel.code) {
        return Err(format!("bad code {}", parcel.code));
    }
    if seen.iter().any(|p| p.code == parcel.code) {
        return Err(format!("duplicate code {}", parcel.code));
    }
    Ok(parcel)
}

fn import(text: &str) -> (Vec<Parcel>, Vec<String>) {
    let mut reader = csv::Reader::from_reader(text.as_bytes());
    let mut parcels = Vec::new();
    let mut problems = Vec::new();
    let headers = match reader.headers() {
        Ok(headers) => headers.clone(),
        Err(error) => return (parcels, vec![format!("line 1: {error}")]),
    };
    for result in reader.records() {
        match result {
            Ok(record) => match read_row(&record, &headers, &parcels) {
                Ok(parcel) => parcels.push(parcel),
                Err(message) => {
                    let line = record.position().map_or(0, |p| p.line());
                    problems.push(format!("line {line}: {message}"));
                }
            },
            Err(error) => {
                let line = error.position().map_or(0, |p| p.line());
                problems.push(format!("line {line}: {error}"));
            }
        }
    }
    (parcels, problems)
}

fn main() {
    let (parcels, problems) = import("code,city,grams\nCL-1,Berlin,500\nCL-2,Bonn,heavy\n");
    println!("{} imported", parcels.len());
    for problem in problems {
        println!("{problem}");
    }
}
`,
hint: 'Loop over `reader.records()` and handle both arms of each result. A small function that returns `Result<Parcel, String>` for one row lets `?` collect the three kinds of message.',
wrong: [['let line = record.position().map_or(0, |p| p.line());', 'let line = parcels.len() + problems.len() + 2;'], ['problems.push(format!("line {line}: {error}"));', 'let _ = (line, error);\n                break;'], ['if seen.iter().any(|p| p.code == parcel.code) {', 'if seen.iter().any(|p| p.code == parcel.code && p.city == parcel.city) {']] }

]
} satisfies Chapter;
