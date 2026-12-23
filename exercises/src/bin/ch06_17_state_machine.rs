#[derive(Debug, PartialEq)]
enum State {
    Idle,
    Running(u32),
    Done,
    Failed,
}

#[allow(dead_code)]
enum Event {
    Start,
    Progress(u32),
    Fail,
}

fn step(state: State, event: Event) -> State {
    state
}

fn main() {
    let s = step(State::Idle, Event::Start);
    println!("{:?}", step(s, Event::Progress(40)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_from_idle() {
        assert_eq!(step(State::Idle, Event::Start), State::Running(0));
    }

    #[test]
    fn adds_progress() {
        assert_eq!(step(State::Running(40), Event::Progress(30)), State::Running(70));
    }

    #[test]
    fn finishes_at_one_hundred() {
        assert_eq!(step(State::Running(60), Event::Progress(40)), State::Done);
        assert_eq!(step(State::Running(90), Event::Progress(40)), State::Done);
    }

    #[test]
    fn fails_only_while_running() {
        assert_eq!(step(State::Running(5), Event::Fail), State::Failed);
        assert_eq!(step(State::Done, Event::Fail), State::Done);
    }

    #[test]
    fn ignores_other_events() {
        assert_eq!(step(State::Running(5), Event::Start), State::Running(5));
        assert_eq!(step(State::Idle, Event::Progress(9)), State::Idle);
    }
}
