use serde::Deserialize;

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

#[cfg(test)]
mod tests {
    use super::*;

    fn run(rows: &str) -> (Vec<Parcel>, Vec<String>) {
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
    }
}
