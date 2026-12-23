#[derive(Debug, Clone, PartialEq)]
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

#[cfg(test)]
mod tests {
    use super::*;

    fn parcel(code: &str, city: &str, grams: u32, status: Status) -> Parcel {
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
    }
}
