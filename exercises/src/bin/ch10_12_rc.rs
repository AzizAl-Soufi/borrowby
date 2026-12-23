use std::rc::Rc;

struct Screen {
    plan: Rc<Vec<String>>,
}

fn open_screens(plan: Rc<Vec<String>>) -> (Screen, Screen, usize) {
    let map = Screen { plan };
    let list = Screen { plan };
    let owners = Rc::strong_count(&list.plan);
    (map, list, owners)
}

fn main() {
    let (map, list, owners) = open_screens(Rc::new(vec![String::from("Elm St")]));
    println!("{owners} {} {}", map.plan.len(), list.plan[0]);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_screens_see_one_plan() {
        let (map, list, owners) = open_screens(Rc::new(vec![String::from("a")]));
        assert!(Rc::ptr_eq(&map.plan, &list.plan));
        assert_eq!(owners, 2);
    }

    #[test]
    fn closing_a_screen_lowers_the_count() {
        let (map, list, _) = open_screens(Rc::new(vec![]));
        drop(map);
        assert_eq!(Rc::strong_count(&list.plan), 1);
    }
}
