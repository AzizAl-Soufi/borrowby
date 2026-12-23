trait Reading<T> {
    fn read(&self) -> T;
}

struct Scale(u32);

impl Reading<u32> for Scale {
    fn read(&self) -> u32 {
        self.0
    }
}

impl Reading<String> for Scale {
    fn read(&self) -> String {
        format!("{} g", self.0)
    }
}

fn heavier_than(scale: &Scale, limit: u32) -> bool {
    let grams = scale.read();
    grams > limit.into()
}

fn main() {
    let label: String = Scale(900).read();
    println!("{label} {}", heavier_than(&Scale(900), 500));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compares_the_weight() {
        assert!(heavier_than(&Scale(900), 500));
        assert!(!heavier_than(&Scale(500), 500));
    }
}
