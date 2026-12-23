struct Tree {
    value: u32,
    left: Option<Box<Tree>>,
    right: Option<Box<Tree>>,
}

impl Tree {
    fn new(value: u32) -> Tree {
        Tree { value, left: None, right: None }
    }

    fn insert(&mut self, value: u32) {
        todo!()
    }

    fn walk(&self, out: &mut Vec<u32>) {
        todo!()
    }
}

fn main() {
    let mut tree = Tree::new(5);
    tree.insert(3);
    let mut out = Vec::new();
    tree.walk(&mut out);
    println!("{out:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn build(values: &[u32]) -> Tree {
        let mut tree = Tree::new(values[0]);
        for &v in &values[1..] {
            tree.insert(v);
        }
        tree
    }

    fn all(tree: &Tree) -> Vec<u32> {
        let mut out = Vec::new();
        tree.walk(&mut out);
        out
    }

    #[test]
    fn follows_the_example() {
        assert_eq!(all(&build(&[5, 3, 8, 4])), vec![3, 4, 5, 8]);
    }

    #[test]
    fn smaller_goes_left() {
        let tree = build(&[5, 3]);
        assert_eq!(tree.left.as_ref().map(|t| t.value), Some(3));
        assert!(tree.right.is_none());
    }

    #[test]
    fn equal_goes_right() {
        let tree = build(&[5, 5]);
        assert!(tree.left.is_none());
        assert_eq!(all(&tree), vec![5, 5]);
    }

    #[test]
    fn goes_down_several_levels() {
        let tree = build(&[9, 1, 8, 2, 7]);
        assert_eq!(all(&tree), vec![1, 2, 7, 8, 9]);
    }

    #[test]
    fn a_single_value() {
        assert_eq!(all(&Tree::new(1)), vec![1]);
    }

    #[test]
    fn appends_to_what_is_there() {
        let mut out = vec![0];
        Tree::new(2).walk(&mut out);
        assert_eq!(out, vec![0, 2]);
    }
}
